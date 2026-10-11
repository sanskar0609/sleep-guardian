import os
import shutil
import pandas as pd
import numpy as np
import yaml
import json
import itertools
from collections import defaultdict

def load_config():
    with open("../configs/config.yaml", "r") as f:
        return yaml.safe_load(f)

def main():
    config = load_config()
    crops_dir = config["dataset"]["crops_dir"]
    labels_csv = os.path.join(crops_dir, "pseudo_labels.csv")
    quality_csv = os.path.join("..", "dataset", "quality_report.csv")
    
    # 1. Load labels
    df = pd.read_csv(labels_csv)
    df = df[df["pseudo_label"].isin(["AWAKE", "SLEEPING"])]
    
    # Check valid images from quality check if exists
    if os.path.exists(quality_csv):
        q_df = pd.read_csv(quality_csv)
        valid_paths = set(q_df[q_df["status"] != "Reject"]["image"].apply(lambda x: os.path.basename(x.replace('\\', '/'))))
        
        # reconstruct base names from pseudo labels
        def get_fname(row):
            return f"{row['subject']}_{row['video'].replace('.avi','')}_f{row['frame_idx']}.jpg"
        
        df["fname"] = df.apply(get_fname, axis=1)
        orig_len = len(df)
        df = df[df["fname"].isin(valid_paths)]
        print(f"Applying quality filter: {orig_len} -> {len(df)}")
    
    # Subject breakdown
    subj_stats = []
    subjects = df["subject"].unique()
    for subj in subjects:
        sub_df = df[df["subject"] == subj]
        aw = len(sub_df[sub_df["pseudo_label"] == "AWAKE"])
        sl = len(sub_df[sub_df["pseudo_label"] == "SLEEPING"])
        tot = aw + sl
        pct = (sl / tot * 100) if tot > 0 else 0
        subj_stats.append({
            "subject_id": subj,
            "total_samples": tot,
            "awake_samples": aw,
            "sleeping_samples": sl,
            "uncertain_samples": 0,  # we filtered them out
            "sleeping_percentage": round(pct, 2)
        })
        
    subj_df = pd.DataFrame(subj_stats).sort_values("sleeping_samples", ascending=False)
    subj_df.to_csv(os.path.join("..", "results", "split_analysis", "subject_class_distribution.csv"), index=False)
    print("Subject breakdown:\n", subj_df.to_string())

    # Generate 10000 random splits
    n_splits = 10000
    np.random.seed(42)
    
    best_score = float('inf')
    best_split = None
    best_counts = None
    
    tot_aw = df[df["pseudo_label"] == "AWAKE"].shape[0]
    tot_sl = df[df["pseudo_label"] == "SLEEPING"].shape[0]
    tot_samples = tot_aw + tot_sl
    
    w_train, w_val, w_test = 0.70, 0.15, 0.15
    
    for i in range(n_splits):
        # randomly shuffle subjects
        shuffled = np.random.permutation(subjects)
        
        n = len(shuffled)
        # Random assignment maintaining roughly sizes
        n_tr = int(n * w_train)
        n_v = int(n * w_val)
        
        # Add some jitter to split sizes to explore more space
        jitter_tr = np.random.randint(-2, 3)
        jitter_v = np.random.randint(-1, 2)
        
        n_tr += jitter_tr
        n_v += jitter_v
        
        n_tr = max(1, min(n - 2, n_tr))
        n_v = max(1, min(n - n_tr - 1, n_v))
        
        tr_sub = shuffled[:n_tr]
        v_sub = shuffled[n_tr:n_tr+n_v]
        te_sub = shuffled[n_tr+n_v:]
        
        cfg_counts = {"train": {"AWAKE": 0, "SLEEPING": 0}, "val": {"AWAKE": 0, "SLEEPING": 0}, "test": {"AWAKE": 0, "SLEEPING": 0}}
        
        for subj in tr_sub:
            s_row = subj_df[subj_df["subject_id"] == subj].iloc[0]
            cfg_counts["train"]["AWAKE"] += s_row["awake_samples"]
            cfg_counts["train"]["SLEEPING"] += s_row["sleeping_samples"]
            
        for subj in v_sub:
            s_row = subj_df[subj_df["subject_id"] == subj].iloc[0]
            cfg_counts["val"]["AWAKE"] += s_row["awake_samples"]
            cfg_counts["val"]["SLEEPING"] += s_row["sleeping_samples"]
            
        for subj in te_sub:
            s_row = subj_df[subj_df["subject_id"] == subj].iloc[0]
            cfg_counts["test"]["AWAKE"] += s_row["awake_samples"]
            cfg_counts["test"]["SLEEPING"] += s_row["sleeping_samples"]
            
        # Check hard constraints
        valid = True
        for s in ["train", "val", "test"]:
            if cfg_counts[s]["AWAKE"] < 20 or cfg_counts[s]["SLEEPING"] < 20:
                valid = False
                break
                
        if not valid:
            continue
            
        # Score the split (lower is better)
        # 1. Target overall dataset proportions
        sz_tr = sum(cfg_counts["train"].values()) / tot_samples
        sz_v = sum(cfg_counts["val"].values()) / tot_samples
        sz_te = sum(cfg_counts["test"].values()) / tot_samples
        
        sz_penalty = abs(sz_tr - w_train) + abs(sz_v - w_val) + abs(sz_te - w_test)
        
        # 2. Target class ratios
        base_aw = tot_aw / tot_samples
        
        cur_aw_tr = cfg_counts["train"]["AWAKE"] / max(1, sum(cfg_counts["train"].values()))
        cur_aw_v = cfg_counts["val"]["AWAKE"] / max(1, sum(cfg_counts["val"].values()))
        cur_aw_te = cfg_counts["test"]["AWAKE"] / max(1, sum(cfg_counts["test"].values()))
        
        cls_penalty = abs(cur_aw_tr - base_aw) + abs(cur_aw_v - base_aw) + abs(cur_aw_te - base_aw)
        
        score = sz_penalty * 1.0 + cls_penalty * 2.0
        
        if score < best_score:
            best_score = score
            best_split = {"train": tr_sub, "val": v_sub, "test": te_sub}
            best_counts = cfg_counts
            
    if best_split is None:
        print("NO FEASIBLE SUBJECT-INDEPENDENT SPLIT FOUND")
        with open(os.path.join("..", "results", "split_analysis", "final_split_manifest.csv"), "w") as f:
            f.write("ERROR_NO_SPLIT_FOUND")
        return
        
    print("\nBest split found!")
    print(json.dumps(best_counts, indent=2))
    
    # Save manifest
    manifest = []
    for split, subs in best_split.items():
        for sub in subs:
            manifest.append({"subject_id": sub, "split": split})
            
    man_df = pd.DataFrame(manifest)
    man_df.to_csv(os.path.join("..", "results", "split_analysis", "final_split_manifest.csv"), index=False)
    
    # Generate yolo_stratified
    out_dir = os.path.join("..", "dataset", "yolo_stratified")
    if os.path.exists(out_dir):
        shutil.rmtree(out_dir)
        
    for split in ["train", "val", "test"]:
        for cls in ["AWAKE", "SLEEPING"]:
            os.makedirs(os.path.join(out_dir, split, cls), exist_ok=True)
            
    for _, row in df.iterrows():
        subj_split = man_df[man_df["subject_id"] == row["subject"]].iloc[0]["split"]
        src = row["crop_path"]
        if not os.path.exists(src):
            continue
        dst = os.path.join(out_dir, subj_split, row["pseudo_label"], get_fname(row))
        shutil.copy2(src, dst)
        
    print("Stratified dataset generated successfully.")

if __name__ == "__main__":
    main()

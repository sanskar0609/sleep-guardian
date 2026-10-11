import os
import shutil
import yaml
import pandas as pd
import numpy as np

def load_config():
    with open("../configs/config.yaml", "r") as f:
        return yaml.safe_load(f)

def main():
    config = load_config()
    crops_dir = config["dataset"]["crops_dir"]
    yolo_dir = config["dataset"]["yolo_dir"]
    
    labels_csv = os.path.join(crops_dir, "pseudo_labels.csv")
    if not os.path.exists(labels_csv):
        print(f"Labels not found at {labels_csv}. Run 02_heuristic_labeler.py first.")
        return
        
    df = pd.read_csv(labels_csv)
    # Filter out UNCERTAIN
    orig_len = len(df)
    df = df[df["pseudo_label"].isin(["AWAKE", "SLEEPING"])]
    print(f"Filtered out {orig_len - len(df)} UNCERTAIN frames. {len(df)} frames left for training.")
    
    # Split by Subject (Subject Independent)
    subjects = df["subject"].unique()
    np.random.seed(config["training"]["seed"])
    np.random.shuffle(subjects)
    
    train_ratio = config["split_ratios"]["train"]
    val_ratio = config["split_ratios"]["val"]
    
    n_train = int(len(subjects) * train_ratio)
    n_val = int(len(subjects) * val_ratio)
    
    train_subs = subjects[:n_train]
    val_subs = subjects[n_train:n_train+n_val]
    test_subs = subjects[n_train+n_val:]
    
    print(f"Subjects split: Train: {len(train_subs)}, Val: {len(val_subs)}, Test: {len(test_subs)}")
    
    # Create Directories
    for split in ["train", "val", "test"]:
        for cls in ["AWAKE", "SLEEPING"]:
            os.makedirs(os.path.join(yolo_dir, split, cls), exist_ok=True)
            
    # Copy files
    for _, row in df.iterrows():
        src = row["crop_path"]
        if not os.path.exists(src):
            continue
            
        subj = row["subject"]
        cls = row["pseudo_label"]
        
        if subj in train_subs:
            split = "train"
        elif subj in val_subs:
            split = "val"
        else:
            split = "test"
            
        # Give unique name honoring subject and original frame
        filename = f"{subj}_{row['video'].replace('.avi','')}_f{row['frame_idx']}.jpg"
        dst = os.path.join(yolo_dir, split, cls, filename)
        shutil.copy2(src, dst)
        
    print("Dataset successfully organized into YOLO classification format.")

if __name__ == "__main__":
    main()

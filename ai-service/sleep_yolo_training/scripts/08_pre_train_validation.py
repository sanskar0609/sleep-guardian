import os
import glob
import pandas as pd
from collections import defaultdict
import yaml

def load_config():
    with open("../configs/config.yaml", "r") as f:
        return yaml.safe_load(f)

def run_validation():
    config = load_config()
    yolo_dir = os.path.join("..", "dataset", "yolo_stratified")
    
    splits = ["train", "val", "test"]
    classes = ["AWAKE", "SLEEPING"]
    
    counts = {s: {c: 0 for c in classes} for s in splits}
    subjects = {s: set() for s in splits}
    
    for split in splits:
        for cls in classes:
            folder = os.path.join(yolo_dir, split, cls)
            if not os.path.exists(folder):
                continue
            images = glob.glob(os.path.join(folder, "*.jpg"))
            counts[split][cls] = len(images)
            
            for img in images:
                # filename format: {subj}_{video}_f{frame_idx}.jpg
                basename = os.path.basename(img)
                subj = basename.split("_")[0]
                subjects[split].add(subj)
                
    print("--- DATASET SUMMARY ---")
    total_awake = 0
    total_sleeping = 0
    for split in splits:
        print(f"{split.capitalize()}:")
        for cls in classes:
            c = counts[split][cls]
            print(f"    {cls}: {c}")
            if cls == "AWAKE": total_awake += c
            else: total_sleeping += c
            
        print(f"    Subjects: {sorted(list(subjects[split]))}")
        print()
        
    print("--- SUBJECT LEAKAGE CHECK ---")
    leakage = False
    if subjects["train"].intersection(subjects["val"]): leakage = True
    if subjects["train"].intersection(subjects["test"]): leakage = True
    if subjects["val"].intersection(subjects["test"]): leakage = True
    print(f"Leakage Detected: {leakage}")
    
    if leakage:
        print("ERROR: DATA LEAKAGE DETECTED.")
        import sys
        sys.exit(1)
    
    print("--- MIN CLASS SAMPLE CHECK ---")
    min_samples = 20
    failed_split = False
    for split in splits:
        for cls in classes:
            if counts[split][cls] < min_samples:
                print(f"ERROR: {split} / {cls} has {counts[split][cls]} samples (minimum {min_samples} required)")
                failed_split = True
                
    if failed_split:
        print("ERROR: MIN CLASS SAMPLES NOT MET. STOPPING.")
        import sys
        sys.exit(1)
        
    print("--- CLASS BALANCE ---")
    total = total_awake + total_sleeping
    print(f"AWAKE count: {total_awake} ({total_awake/total*100:.1f}%)")
    print(f"SLEEPING count: {total_sleeping} ({total_sleeping/total*100:.1f}%)")
    r = max(total_awake, total_sleeping) / max(min(total_awake, total_sleeping), 1)
    print(f"Imbalance ratio: {r:.2f}:1")
    
if __name__ == "__main__":
    run_validation()

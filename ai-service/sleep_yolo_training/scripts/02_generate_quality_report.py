import os
import pandas as pd
import shutil
import glob
import numpy as np

def main():
    label_path = os.path.join("..", "dataset", "person_crops", "pseudo_labels.csv")
    if not os.path.exists(label_path):
        return
        
    df = pd.read_csv(label_path)
    
    # Generate stats report
    stats = []
    classes = ["AWAKE", "SLEEPING", "UNCERTAIN"]
    total = len(df)
    
    for cls in classes:
        sub = df[df["pseudo_label"] == cls]
        count = len(sub)
        mean_conf = sub["confidence"].mean() if count > 0 else 0
        
        # Merge with measurements to get mean movement and spine angle
        meas_path = os.path.join("..", "results", "label_analysis", "heuristic_measurements.csv")
        if os.path.exists(meas_path):
            meas_df = pd.read_csv(meas_path)
            merged = pd.merge(sub, meas_df, left_on=["subject", "video", "timestamp", "frame_idx"], right_on=["subject_id", "video", "timestamp", "frame"], how="inner")
            mean_angle = merged["spine_angle"].mean() if len(merged) > 0 else 0
            mean_movement = merged["movement_score"].mean() if len(merged) > 0 else 0
        else:
            mean_angle = 0
            mean_movement = 0
            
        stats.append({
            "label": cls,
            "count": count,
            "percentage": f"{(count/total*100):.1f}%" if total > 0 else "0%",
            "mean_confidence": round(mean_conf, 2),
            "mean_spine_angle": round(mean_angle, 2),
            "mean_movement": round(mean_movement, 2)
        })
        
        # Sample max 25 images
        sampled = sub.sample(n=min(25, count), random_state=42) if count > 0 else []
        for i, row in sampled.iterrows():
            src = row["crop_path"]
            if os.path.exists(src):
                dst = os.path.join("..", "results", "label_analysis", "examples", cls, os.path.basename(src))
                shutil.copy2(src, dst)
                
    pd.DataFrame(stats).to_csv(os.path.join("..", "results", "label_analysis", "pseudo_label_report.csv"), index=False)
    print("Pseudo label report and samples generated.")

if __name__ == "__main__":
    main()

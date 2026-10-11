import os
import pandas as pd
import argparse

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--min_dur", type=int, default=5)
    parser.add_argument("--angle_thresh", type=float, default=60.0)
    parser.add_argument("--out_csv", type=str, default="pseudo_labels.csv")
    args = parser.parse_args()

    meas_path = os.path.join("..", "results", "label_analysis", "heuristic_measurements.csv")
    if not os.path.exists(meas_path):
        print(f"Measurements not found, run labeler first")
        return
        
    df = pd.read_csv(meas_path)
    
    results = []
    grouped = df.groupby(["subject_id", "video"])
    for (subj, vid), group in grouped:
        group = group.sort_values("timestamp")
        labels = []
        confidences = []
        consecutive = 0
        
        for i, row in group.iterrows():
            ang = row["spine_angle"]
            mov = row["movement_score"]
            ar = row["aspect_ratio"]
            
            if pd.isna(ang):
                labels.append("UNCERTAIN"); confidences.append(0.0); consecutive = 0
                continue
                
            is_horiz = ang < args.angle_thresh or ar > 1.2
            is_still = mov < 50.0
            
            if is_horiz and is_still:
                consecutive += 1
                if consecutive >= args.min_dur:
                    labels.append("SLEEPING")
                    confidences.append(0.9)
                else:
                    labels.append("UNCERTAIN")
                    confidences.append(0.5)
            else:
                consecutive = 0
                if ang >= args.angle_thresh:
                    labels.append("AWAKE")
                    confidences.append(0.9)
                else:
                    labels.append("UNCERTAIN")
                    confidences.append(0.5)
                    
        group["pseudo_label"] = labels
        group["confidence"] = confidences
        # map columns back to original
        group["subject"] = group["subject_id"]
        group["frame_idx"] = group["frame"]
        
        # we need original extraction log for paths
        results.append(group)
        
    final_df = pd.concat(results, ignore_index=True)
    
    # merge with extraction log to get paths
    ext_log = pd.read_csv(os.path.join("..", "dataset", "person_crops", "extraction_log.csv"))
    merged = pd.merge(ext_log, final_df, on=["subject", "video", "frame_idx", "timestamp"])
    
    out_path = os.path.join("..", "dataset", "person_crops", args.out_csv)
    merged.to_csv(out_path, index=False)
    print(f"Fast labeler saved to {out_path}")

if __name__ == "__main__":
    main()

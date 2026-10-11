import os
import yaml
import pandas as pd
import numpy as np
import math
import argparse
from ultralytics import YOLO

def load_config():
    with open("../configs/config.yaml", "r") as f:
        return yaml.safe_load(f)

def calculate_spine_angle(keypoints):
    if keypoints is None or len(keypoints) == 0:
        return None
    kpts = keypoints[0] 
    if len(kpts) < 13:
        return None
    l_sh, r_sh = kpts[5], kpts[6]
    l_hip, r_hip = kpts[11], kpts[12]
    
    vis_thresh = 0.3
    if (l_sh[2] < vis_thresh and r_sh[2] < vis_thresh) or (l_hip[2] < vis_thresh and r_hip[2] < vis_thresh):
        return None
        
    sh_x, sh_y = (l_sh[0] + r_sh[0]) / 2.0, (l_sh[1] + r_sh[1]) / 2.0
    hip_x, hip_y = (l_hip[0] + r_hip[0]) / 2.0, (l_hip[1] + r_hip[1]) / 2.0
    
    dx = abs(sh_x - hip_x)
    dy = abs(sh_y - hip_y)
    return math.degrees(math.atan2(dy, dx))

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--min_dur", type=int, default=5)
    parser.add_argument("--angle_thresh", type=float, default=60.0)
    parser.add_argument("--out_csv", type=str, default="pseudo_labels.csv")
    args = parser.parse_args()

    config = load_config()
    crops_dir = config["dataset"]["crops_dir"]
    log_path = os.path.join(crops_dir, "extraction_log.csv")
    
    df = pd.read_csv(log_path)
    
    pose_model_path = os.path.join("..", "..", "yolov8s-pose.pt")
    if not os.path.exists(pose_model_path):
        pose_model_path = "yolov8n-pose.pt"
    pose_model = YOLO(pose_model_path)
    
    results = []
    measurements = []
    
    grouped = df.groupby(["subject", "video"])
    for (subj, vid), group in grouped:
        group = group.sort_values("timestamp")
        
        angles, cxs, cys, widths, heights, aspect_ratios, pose_confs = [], [], [], [], [], [], []
        
        for _, row in group.iterrows():
            img_path = row["crop_path"]
            if not os.path.exists(img_path):
                angles.append(None); cxs.append(None); cys.append(None)
                widths.append(None); heights.append(None); aspect_ratios.append(None)
                pose_confs.append(None)
                continue
                
            res = pose_model(img_path, verbose=False)
            w = row["box_x2"] - row["box_x1"]
            h = row["box_y2"] - row["box_y1"]
            ar = w / float(h) if h > 0 else 0
            
            widths.append(w); heights.append(h); aspect_ratios.append(ar)
            cxs.append((row["box_x1"] + row["box_x2"]) / 2.0)
            cys.append((row["box_y1"] + row["box_y2"]) / 2.0)
            
            if len(res) > 0 and res[0].keypoints is not None and res[0].keypoints.data is not None:
                kpts = res[0].keypoints.data.cpu().numpy()
                ang = calculate_spine_angle(kpts)
                angles.append(ang)
                # average confidence of sh and hip
                if len(kpts[0]) > 12:
                    conf = np.mean([kpts[0][5][2], kpts[0][6][2], kpts[0][11][2], kpts[0][12][2]])
                    pose_confs.append(conf)
                else:
                    pose_confs.append(0)
            else:
                angles.append(None); pose_confs.append(0)
                
        group["spine_angle"] = angles
        group["cx"], group["cy"] = cxs, cys
        
        # calculate movement score distance
        movements = [0.0]
        for i in range(1, len(cxs)):
            if cxs[i] is not None and cxs[i-1] is not None:
                dx = cxs[i] - cxs[i-1]
                dy = cys[i] - cys[i-1]
                movements.append(math.sqrt(dx*dx + dy*dy))
            else:
                movements.append(0.0)
                
        group["movement_score"] = movements
        group["person_bbox_width"] = widths
        group["person_bbox_height"] = heights
        group["aspect_ratio"] = aspect_ratios
        group["pose_confidence"] = pose_confs
        
        # Save measurements
        for _, r in group.iterrows():
            measurements.append({
                "video": r["video"],
                "subject_id": r["subject"],
                "frame": r["frame_idx"],
                "timestamp": r["timestamp"],
                "spine_angle": r["spine_angle"],
                "movement_score": r["movement_score"],
                "person_bbox_width": r["person_bbox_width"],
                "person_bbox_height": r["person_bbox_height"],
                "aspect_ratio": r["aspect_ratio"],
                "pose_confidence": r["pose_confidence"]
            })
        
        labels, confidences = [], []
        consecutive = 0
        
        for i, row in group.iterrows():
            ang = row["spine_angle"]
            mov = row["movement_score"]
            ar = row["aspect_ratio"]
            
            # Use rules: horizontal + low movement + wide aspect ratio hint
            if ang is None:
                labels.append("UNCERTAIN"); confidences.append(0.0); consecutive = 0
                continue
                
            is_horiz = ang < args.angle_thresh or ar > 1.2
            is_still = mov < 50.0  # reasonable pixel movement
            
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
        results.append(group)
        
    final_df = pd.concat(results, ignore_index=True)
    out_csv_path = os.path.join(crops_dir, args.out_csv)
    final_df.to_csv(out_csv_path, index=False)
    
    meas_df = pd.DataFrame(measurements)
    meas_df.to_csv(os.path.join("..", "results", "label_analysis", "heuristic_measurements.csv"), index=False)

if __name__ == "__main__":
    main()

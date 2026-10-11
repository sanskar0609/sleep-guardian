import os
import cv2
import uuid
import yaml
import glob
import pandas as pd
from ultralytics import YOLO

def load_config():
    with open("../configs/config.yaml", "r") as f:
        return yaml.safe_load(f)

def pad_and_crop(frame, box, margin_ratio=0.1):
    h, w = frame.shape[:2]
    x1, y1, x2, y2 = box
    
    bw = x2 - x1
    bh = y2 - y1
    
    mx = int(bw * margin_ratio)
    my = int(bh * margin_ratio)
    
    nx1 = max(0, int(x1 - mx))
    ny1 = max(0, int(y1 - my))
    nx2 = min(w, int(x2 + mx))
    ny2 = min(h, int(y2 + my))
    
    return frame[ny1:ny2, nx1:nx2]

def main():
    config = load_config()
    raw_dir = config["dataset"]["raw_video_dir"]
    crops_dir = config["dataset"]["crops_dir"]
    sample_fps = config["sampling"]["sample_fps"]
    model_path = config["detection"]["model_path"]
    min_conf = config["detection"]["min_confidence"]
    margin = config["detection"]["margin_ratio"]
    
    os.makedirs(crops_dir, exist_ok=True)
    
    # Use parent model directory for weights
    yolo_weight_path = os.path.join("..", "..", model_path)
    if not os.path.exists(yolo_weight_path):
        print(f"Weights not found at {yolo_weight_path}, letting ultralytics download.")
        model = YOLO(model_path)
    else:
        model = YOLO(yolo_weight_path)
        
    records = []
    
    subjects = os.listdir(raw_dir)
    for subject in subjects:
        subj_path = os.path.join(raw_dir, subject)
        if not os.path.isdir(subj_path):
            continue
            
        videos = glob.glob(os.path.join(subj_path, "*.avi"))
        for v in videos:
            v_name = os.path.basename(v).lower()
            # Only process RGB
            if "rgb" not in v_name and "newfile" not in v_name:
                continue
            
            print(f"Processing: {subject} / {os.path.basename(v)}")
            cap = cv2.VideoCapture(v)
            fps = cap.get(cv2.CAP_PROP_FPS)
            if fps <= 0:
                fps = 30.0
                
            frame_interval = max(1, int(fps / sample_fps))
            
            frame_idx = 0
            while True:
                ret, frame = cap.retrieve() if frame_idx > 0 else cap.read()
                if not ret:
                    # try grabbing if retrieve failed on first read? 
                    # actually standard read is fine, let's just grab/retrieve to skip frames efficiently
                    pass
                
                ret = cap.grab()
                if not ret:
                    break
                
                frame_idx += 1
                if frame_idx % frame_interval != 0:
                    continue
                    
                ret, frame = cap.retrieve()
                if not ret:
                    break
                
                timestamp = frame_idx / fps
                
                # YOLO Inference
                results = model(frame, classes=[0], conf=min_conf, verbose=False)
                if len(results) > 0 and len(results[0].boxes) > 0:
                    boxes = results[0].boxes
                    # Take the largest person box if multiple
                    largest_area = 0
                    best_box = None
                    best_id = 0
                    for i in range(len(boxes)):
                        xyxy = boxes.xyxy[i].cpu().numpy()
                        area = (xyxy[2] - xyxy[0]) * (xyxy[3] - xyxy[1])
                        if area > largest_area:
                            largest_area = area
                            best_box = xyxy
                            
                    if best_box is not None:
                        crop = pad_and_crop(frame, best_box, margin)
                        
                        out_subj_dir = os.path.join(crops_dir, subject)
                        os.makedirs(out_subj_dir, exist_ok=True)
                        
                        file_name = f"frame_{frame_idx}_{timestamp:.1f}s.jpg"
                        out_path = os.path.join(out_subj_dir, file_name)
                        
                        cv2.imwrite(out_path, crop)
                        
                        records.append({
                            "subject": subject,
                            "video": os.path.basename(v),
                            "frame_idx": frame_idx,
                            "timestamp": round(timestamp, 1),
                            "crop_path": out_path,
                            "box_x1": int(best_box[0]),
                            "box_y1": int(best_box[1]),
                            "box_x2": int(best_box[2]),
                            "box_y2": int(best_box[3])
                        })
                        
            cap.release()
            
    df = pd.DataFrame(records)
    log_path = os.path.join(crops_dir, "extraction_log.csv")
    df.to_csv(log_path, index=False)
    print(f"Extraction complete! Saved {len(df)} crops. Log: {log_path}")

if __name__ == "__main__":
    main()

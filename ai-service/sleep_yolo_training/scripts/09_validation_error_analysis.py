import os
import shutil
import pandas as pd
from ultralytics import YOLO

def main():
    val_dir = os.path.join("..", "dataset", "yolo_stratified", "val")
    model_path = os.path.join("runs", "sleep_classifier", "baseline", "weights", "best.pt")
    
    if not os.path.exists(model_path):
        print(f"Model not found at {model_path}")
        return
        
    model = YOLO(model_path)
    
    classes = ["AWAKE", "SLEEPING"]
    records = []
    
    # ensure output dirs exist
    err_dir = os.path.join("..", "results", "error_analysis")
    aw_sl_dir = os.path.join(err_dir, "AWAKE_as_SLEEPING")
    sl_aw_dir = os.path.join(err_dir, "SLEEPING_as_AWAKE")
    os.makedirs(aw_sl_dir, exist_ok=True)
    os.makedirs(sl_aw_dir, exist_ok=True)
    
    for true_cls in classes:
        cls_dir = os.path.join(val_dir, true_cls)
        if not os.path.exists(cls_dir): continue
        
        for img_name in os.listdir(cls_dir):
            if not img_name.endswith(".jpg"): continue
            img_path = os.path.join(cls_dir, img_name)
            
            # Predict
            res = model(img_path, verbose=False)
            if len(res) == 0: continue
            
            probs = res[0].probs
            pred_id = int(probs.top1)
            pred_conf = float(probs.top1conf)
            pred_cls = model.names[pred_id]
            
            if pred_cls != true_cls:
                # Misclassification
                parts = img_name.split("_")
                subj = parts[0]
                # rebuild video name
                try:
                    f_idx = parts.index([p for p in parts if p.startswith('f')][-1])
                    video = "_".join(parts[1:f_idx]) + ".avi"
                except:
                    video = "unknown"
                    
                records.append({
                    "image": img_name,
                    "true_class": true_cls,
                    "predicted_class": pred_cls,
                    "confidence": round(pred_conf, 2),
                    "subject_id": subj,
                    "source_video": video,
                    "timestamp": "unknown" # Need to extract from original or csv, simplify for now
                })
                
                if true_cls == "AWAKE" and pred_cls == "SLEEPING":
                    shutil.copy2(img_path, os.path.join(aw_sl_dir, img_name))
                elif true_cls == "SLEEPING" and pred_cls == "AWAKE":
                    shutil.copy2(img_path, os.path.join(sl_aw_dir, img_name))
                    
    df = pd.DataFrame(records)
    if len(df) > 0:
        df.to_csv(os.path.join(err_dir, "error_analysis.csv"), index=False)
        print(f"Error analysis complete. Found {len(df)} misclassifications.")
    else:
        print("No validation errors found.")
        
if __name__ == "__main__":
    main()

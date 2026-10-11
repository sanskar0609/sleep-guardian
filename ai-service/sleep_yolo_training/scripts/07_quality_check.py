import os
import cv2
import yaml
import glob
import pandas as pd
import numpy as np

def load_config():
    with open("../configs/config.yaml", "r") as f:
        return yaml.safe_load(f)

def variance_of_laplacian(image):
    return cv2.Laplacian(image, cv2.CV_64F).var()

def check_image_quality(img_path):
    img = cv2.imread(img_path)
    if img is None:
        return None, 0, 0, 0, "Corrupted", "Failed to decode"
        
    h, w = img.shape[:2]
    
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blur_score = variance_of_laplacian(gray)
    brightness = np.mean(gray)
    
    status = "OK"
    reason = ""
    
    if w < 20 or h < 20:
        status = "Reject"
        reason = "Too small"
    elif blur_score < 10.0:  # Very blurry
        status = "Reject"
        reason = "Extremely blurry"
    elif brightness < 10.0:  # Extremely dark
        status = "Reject"
        reason = "Extremely dark"
        
    return img, w, h, blur_score, brightness, status, reason

def main():
    config = load_config()
    yolo_dir = os.path.join("..", "dataset", "yolo_stratified")
    
    image_paths = glob.glob(os.path.join(yolo_dir, "**", "*.jpg"), recursive=True)
    print(f"Found {len(image_paths)} images in {yolo_dir} for quality check.")
    
    records = []
    
    for img_path in image_paths:
        img, w, h, blur, bright, status, reason = check_image_quality(img_path)
        
        rel_path = os.path.relpath(img_path, yolo_dir)
        
        if status == "Reject":
            os.remove(img_path)  # Delete rejected images
            
        records.append({
            "image": rel_path,
            "width": w,
            "height": h,
            "blur_score": round(blur, 2),
            "brightness": round(bright, 2),
            "duplicate": False, # simplified
            "status": status,
            "reason": reason
        })
        
    df = pd.DataFrame(records)
    out_csv = os.path.join(os.path.dirname(yolo_dir), "quality_report.csv")
    df.to_csv(out_csv, index=False)
    
    rejected = len(df[df["status"] == "Reject"])
    print(f"Quality check complete. Removed {rejected} images. Log saved to {out_csv}")

if __name__ == "__main__":
    main()

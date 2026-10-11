import os
import yaml
import json
import pandas as pd
from ultralytics import YOLO

def load_config():
    with open("../configs/config.yaml", "r") as f:
        return yaml.safe_load(f)

def main():
    config = load_config()
    model_path = os.path.join("runs", "sleep_classifier", "baseline", "weights", "best.pt")
    yolo_dir = os.path.join("..", "dataset", "yolo_stratified")
    
    if not os.path.exists(model_path):
        print(f"Model not found at {model_path}.")
        return
        
    print(f"Evaluating model: {model_path} on Validation Set")
    model = YOLO(model_path)
    
    # We use model.val() on the validation split
    metrics = model.val(data=yolo_dir, split="val")
    
    # metrics contains per class accuracy if classification
    # For ultralytics classification top1 and top5 are available
    
    metrics_dict = {
        "model": "YOLO11n-cls",
        "classes": ["AWAKE", "SLEEPING"],
        "validation": {
            "accuracy": metrics.top1,
            "top5_accuracy": metrics.top5,
            "fitness": metrics.fitness,
        }
    }
    
    # Actually ultralytics classification doesn't natively return per-class precision and recall directly in standard val struct easily,
    # it gives confusion matrix. Let's extract from confusion matrix if available, or just compute it manually doing prediction on val.
    
    val_dir = os.path.join(yolo_dir, "val")
    classes = ["AWAKE", "SLEEPING"]
    
    y_true = []
    y_pred = []
    
    for true_cls in classes:
        cls_dir = os.path.join(val_dir, true_cls)
        if not os.path.exists(cls_dir): continue
        for img_name in os.listdir(cls_dir):
            if not img_name.endswith(".jpg"): continue
            img_path = os.path.join(cls_dir, img_name)
            res = model(img_path, verbose=False)
            if len(res) == 0: continue
            pred_id = int(res[0].probs.top1)
            pred_cls = model.names[pred_id]
            
            y_true.append(true_cls)
            y_pred.append(pred_cls)
            
    # Calculate Precision, Recall, F1
    for cls in classes:
        tp = sum(1 for t, p in zip(y_true, y_pred) if t == cls and p == cls)
        fp = sum(1 for t, p in zip(y_true, y_pred) if t != cls and p == cls)
        fn = sum(1 for t, p in zip(y_true, y_pred) if t == cls and p != cls)
        
        precision = tp / (tp + fp) if (tp + fp) > 0 else 0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0
        f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0
        
        key_cls = cls.lower()
        metrics_dict["validation"][f"precision_{key_cls}"] = round(precision, 4)
        metrics_dict["validation"][f"recall_{key_cls}"] = round(recall, 4)
        metrics_dict["validation"][f"f1_{key_cls}"] = round(f1, 4)
    
    out_dir = os.path.join("..", "results")
    with open(os.path.join(out_dir, "baseline_metrics.json"), "w") as f:
        json.dump(metrics_dict, f, indent=4)
        
    print("Evaluation complete. Metrics saved to results/baseline_metrics.json")

if __name__ == "__main__":
    main()

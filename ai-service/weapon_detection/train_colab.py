"""
Google Colab Training Script for SleepGuardian Weapon Detection
Optimized for Google Colab Free Tier (Tesla T4 GPU).
"""

import os
import argparse
from ultralytics import YOLO

def main():
    parser = argparse.ArgumentParser(description="Train YOLO11 Weapon Detection on Google Colab")
    parser.add_argument("--data", default="/content/dataset/data.yaml", help="Path to data.yaml")
    parser.add_argument("--model", default="yolo11n.pt", help="Base model checkpoint (yolo11n.pt, yolov8n.pt)")
    parser.add_argument("--epochs", type=int, default=50, help="Number of training epochs")
    parser.add_argument("--batch", type=int, default=16, help="Batch size (16 or 32 for T4 GPU)")
    parser.add_argument("--imgsz", type=int, default=640, help="Image resolution")
    parser.add_argument("--project", default="/content/runs", help="Output project directory")
    parser.add_argument("--name", default="weapon_detection", help="Run experiment name")
    args = parser.parse_args()

    print("==================================================")
    print(" SleepGuardian Weapon Detection Model Training ")
    print("==================================================")
    print(f"Dataset YAML : {args.data}")
    print(f"Base Model   : {args.model}")
    print(f"Epochs       : {args.epochs}")
    print(f"Batch Size   : {args.batch}")
    print(f"Image Size   : {args.imgsz}")
    print("==================================================\n")

    if not os.path.exists(args.data):
        raise FileNotFoundError(f"data.yaml not found at '{args.data}'. Please verify dataset unzipping.")

    # Initialize model (YOLO11 Nano is extremely fast and lightweight)
    model = YOLO(args.model)

    # Train using GPU (device 0 on Google Colab)
    results = model.train(
        data=args.data,
        epochs=args.epochs,
        batch=args.batch,
        imgsz=args.imgsz,
        project=args.project,
        name=args.name,
        device=0,          # GPU device 0
        workers=4,
        optimizer="auto",
        lr0=0.01,
        save=True,
        save_period=10,
        plots=True,
        exist_ok=True
    )

    best_weight = os.path.join(args.project, args.name, "weights", "best.pt")
    print("\n==================================================")
    print(" Training Completed Successfully!")
    print(f" Best Weights Saved To: {best_weight}")
    print("==================================================")

    # Validate the best model
    print("\nRunning Validation Evaluation...")
    best_model = YOLO(best_weight)
    val_metrics = best_model.val(data=args.data, split="val")
    print(f"Validation mAP50    : {val_metrics.box.map50:.4f}")
    print(f"Validation mAP50-95 : {val_metrics.box.map:.4f}")

    return best_weight

if __name__ == "__main__":
    main()


import yaml
import os
import argparse
from ultralytics import YOLO

def load_config(config_path="configs/config.yaml"):
    current_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    full_config_path = os.path.join(current_dir, config_path)
    with open(full_config_path, "r") as f:
        return yaml.safe_load(f)

def predict(source, config_path="configs/config.yaml"):
    config = load_config(config_path)
    model = YOLO(config["model_checkpoint"], task="detect")
    
    print(f"Running prediction on {source}...")
    
    results = model.predict(
        source=source,
        conf=config["confidence_threshold"],
        iou=config["iou_threshold"],
        imgsz=config["image_size"],
        device=config["device"],
        project=config["output_directory"],
        name="predict",
        save=True,
        save_txt=True
    )
    
    for r in results:
        print(f"Found {len(r.boxes)} detection(s)")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Predict weapons in an image")
    parser.add_argument("--source", type=str, required=True, help="Path to image or video")
    args = parser.parse_args()
    predict(args.source)

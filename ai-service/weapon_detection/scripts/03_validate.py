import yaml
import os
from ultralytics import YOLO

def load_config(config_path="configs/config.yaml"):
    current_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    full_config_path = os.path.join(current_dir, config_path)
    with open(full_config_path, "r") as f:
        return yaml.safe_load(f)

def validate_model(config_path="configs/config.yaml"):
    config = load_config(config_path)
    
    # Needs a trained model checkpoint (e.g. from runs/train/weights/best.pt)
    # Using the specified checkpoint from config for now
    model = YOLO(config["model_checkpoint"], task="detect")
    
    print(f"Validating model on device {config['device']}...")
    
    metrics = model.val(
        data=config["dataset_path"],
        imgsz=config["image_size"],
        batch=config["batch_size"],
        conf=config["confidence_threshold"],
        iou=config["iou_threshold"],
        device=config["device"],
        split="val",
        project=config["output_directory"],
        name="val"
    )
    
    print("Validation complete.")

if __name__ == "__main__":
    validate_model()

import yaml
import os
from ultralytics import YOLO

def load_config():
    with open("../configs/config.yaml", "r") as f:
        return yaml.safe_load(f)

def main():
    config = load_config()
    yolo_dir = os.path.join("..", "dataset", "yolo_stratified")
    
    epochs = 30
    imgsz = config["training"]["image_size"]
    batch = config["training"]["batch_size"]
    patience = 8
    project = "runs/sleep_classifier"
    name = "baseline"
    
    print(f"Starting YOLO training for {epochs} epochs on classification dataset: {yolo_dir}")
    
    # Load model
    model = YOLO("yolo11n-cls.pt")
    
    # Train
    results = model.train(
        data=yolo_dir,
        epochs=epochs,
        imgsz=imgsz,
        batch=batch,
        patience=patience,
        project=project,
        name=name,
        seed=42,
        exist_ok=False # ensure no overwrite
    )
    
    print("Training complete!")

if __name__ == "__main__":
    main()

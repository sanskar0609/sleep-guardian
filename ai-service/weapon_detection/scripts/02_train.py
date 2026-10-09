import yaml
import os
import ultralytics
from ultralytics import YOLO
import time
import json

def load_config(config_path="configs/config.yaml"):
    current_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    full_config_path = os.path.join(current_dir, config_path)
    with open(full_config_path, "r") as f:
        return yaml.safe_load(f)

def run_baseline_training():
    config = load_config()
    data_yaml_path = config["dataset_path"]
    
    print("--- 1. Verification Phase ---")
    print(f"Ultralytics version: {ultralytics.__version__}")
    
    print("Verifying YOLO11n presence (auto-download if missing)...")
    model_checkpoint = config.get("model_checkpoint", "yolo11n.pt")
    model = YOLO(model_checkpoint, task="detect")
    print(f"YOLO detection model '{model_checkpoint}' loaded successfully.")
    
    with open(data_yaml_path, 'r') as f:
        data_yaml = yaml.safe_load(f)
        
    print(f"data.yaml verified at {data_yaml_path}")
    print(f"Class names: {data_yaml.get('names')}")
    print(f"Train path: {data_yaml.get('train')}")
    print(f"Val path: {data_yaml.get('val')}")
    print("-----------------------------\n")
    
    print("--- 2. Training Phase ---")
    start_time = time.time()
    
    project_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "runs")
    
    # We remove device since user said "Use available hardware automatically"
    results = model.train(
        data=data_yaml_path,
        epochs=50,
        imgsz=640,
        seed=42,
        project=project_dir,
        name="baseline",
        exist_ok=True
    )
    
    training_time = time.time() - start_time
    
    print("\n--- 3. Results Output ---")
    print(f"Training completed in {training_time:.2f} seconds.")
    
    # After training, results object contains metrics
    print(f"Metrics: {results.results_dict}")
    
    results_out = {
        "training_time_seconds": training_time,
        "metrics": results.results_dict
    }
    
    # save brief metrics summary
    summary_path = os.path.join(project_dir, "baseline", "metrics_summary.json")
    with open(summary_path, "w") as f:
        json.dump(results_out, f, indent=4)
        
if __name__ == "__main__":
    run_baseline_training()

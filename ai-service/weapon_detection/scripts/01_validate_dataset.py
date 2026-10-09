import yaml
import os

def load_config(config_path="configs/config.yaml"):
    with open(config_path, "r") as f:
        return yaml.safe_load(f)

def validate(config_path="configs/config.yaml"):
    config = load_config(config_path)
    dataset_path = config["dataset_path"]
    
    if os.path.exists(dataset_path):
        print(f"Dataset path validated: {dataset_path}")
        print("Phase 1 validation already succeeded.")
    else:
        print(f"Dataset path NOT FOUND: {dataset_path}")

if __name__ == "__main__":
    validate()

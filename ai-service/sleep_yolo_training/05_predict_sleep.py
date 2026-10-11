import os
import cv2
import yaml
from collections import deque
from ultralytics import YOLO

def load_config():
    with open("configs/config.yaml", "r") as f:
        return yaml.safe_load(f)

class Predictor:
    def __init__(self):
        self.config = load_config()
        self.detector = YOLO(self.config["detection"]["model_path"])
        
        # Load the fine-tuned classifier
        cls_model_path = os.path.join(
            "..", self.config["training"]["project_name"], 
            self.config["training"]["experiment_name"], "weights", "best.pt"
        )
        if not os.path.exists(cls_model_path):
            print(f"Warning: fine-tuned model not found at {cls_model_path}. Using base model.")
            cls_model_path = "yolo11n-cls.pt"
            
        self.classifier = YOLO(cls_model_path)
        self.classes = {v: k for k, v in self.config["classes"].items()}
        self.inv_classes = self.config["classes"]
        
        # Temporal smoothing
        self.history = deque(maxlen=self.config["temporal_rules"]["min_sleep_duration_sec"])
        
    def predict_sleep(self, person_crop):
        # Image classification inference
        results = self.classifier(person_crop, verbose=False)
        probs = results[0].probs
        
        # Determine highest probability class
        class_id = int(probs.top1)
        conf = float(probs.top1conf)
        
        # get state name from standard output, or map if names mismatch
        # yolo-cls default names might be different, let's just use int mapped to our config
        # if the dataset trained properly, classes are 0 (AWAKE) and 1 (SLEEPING)
        state = self.inv_classes.get(class_id, "UNKNOWN")
        
        self.history.append((state, conf))
        
        # Evaluate temporal smoothing
        if len(self.history) == self.history.maxlen:
            # count states
            state_counts = {}
            for s, c in self.history:
                state_counts[s] = state_counts.get(s, 0) + 1
                
            smoothed_state = max(state_counts, key=state_counts.get)
            smoothed_conf = sum(c for s, c in self.history if s == smoothed_state) / state_counts[smoothed_state]
        else:
            smoothed_state = state
            smoothed_conf = conf
            
        return {
            "state": smoothed_state,
            "confidence": round(smoothed_conf, 2),
            "raw_state": state,
            "raw_confidence": round(conf, 2)
        }

if __name__ == "__main__":
    predictor = Predictor()
    print("Initialize successful. Use predictor.predict_sleep(person_crop) for inference.")

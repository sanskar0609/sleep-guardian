"""
Sleep State Classifier service powered by custom-trained YOLO11n-cls.
Classifies person crops into AWAKE or SLEEPING with confidence scores.
"""

import os
import logging
from collections import deque
from typing import Dict, Any, Optional
import numpy as np
from ultralytics import YOLO

logger = logging.getLogger("app.sleep_classifier")

class SleepClassifier:
    def __init__(self, model_path: Optional[str] = None, history_len: int = 5):
        if model_path is None:
            # Check default paths for custom-trained weights
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            candidates = [
                os.path.join(base_dir, "sleep_yolo_training", "models", "best.pt"),
                os.path.join(base_dir, "sleep_yolo_training", "scripts", "runs", "sleep_classifier", "baseline", "weights", "best.pt"),
                os.path.join(base_dir, "sg_sleep.pt"),
                os.path.join(base_dir, "yolo11n-cls.pt")
            ]
            model_path = next((p for p in candidates if os.path.exists(p)), "yolo11n-cls.pt")

        self.model_path = model_path
        logger.info(f"Loading SleepClassifier model from: {self.model_path}")
        try:
            self.model = YOLO(self.model_path, task="classify")
            self.names = self.model.names
        except Exception as e:
            logger.error(f"Failed to load SleepClassifier model ({self.model_path}): {e}")
            self.model = None
            self.names = {0: "AWAKE", 1: "SLEEPING"}

        self.track_histories: Dict[int, deque] = {}
        self.history_len = history_len

    def classify_crop(self, person_crop: np.ndarray, track_id: Optional[int] = None) -> Dict[str, Any]:
        """
        Classifies a single cropped person image into AWAKE or SLEEPING.
        Args:
            person_crop: BGR or RGB numpy array of the person crop.
            track_id: Optional tracking ID for temporal smoothing across video frames.
        Returns:
            dict containing state ('AWAKE' | 'SLEEPING'), confidence, and raw class scores.
        """
        if self.model is None or person_crop is None or person_crop.size == 0:
            return {"state": "AWAKE", "confidence": 0.5, "is_sleeping": False}

        try:
            results = self.model(person_crop, verbose=False)
            if not results or not hasattr(results[0], "probs"):
                return {"state": "AWAKE", "confidence": 0.5, "is_sleeping": False}

            probs = results[0].probs
            top1_id = int(probs.top1)
            raw_state = self.names.get(top1_id, "AWAKE").upper()
            raw_conf = float(probs.top1conf)

            # Apply temporal smoothing if tracking ID is supplied
            if track_id is not None:
                if track_id not in self.track_histories:
                    self.track_histories[track_id] = deque(maxlen=self.history_len)
                self.track_histories[track_id].append((raw_state, raw_conf))

                history = self.track_histories[track_id]
                counts = {}
                for s, _ in history:
                    counts[s] = counts.get(s, 0) + 1

                smoothed_state = max(counts, key=counts.get)
                smoothed_conf = sum(c for s, c in history if s == smoothed_state) / counts[smoothed_state]
                final_state = smoothed_state
                final_conf = smoothed_conf
            else:
                final_state = raw_state
                final_conf = raw_conf

            is_sleeping = final_state == "SLEEPING"

            return {
                "state": final_state,
                "confidence": round(final_conf, 3),
                "is_sleeping": is_sleeping,
                "raw_state": raw_state,
                "raw_confidence": round(raw_conf, 3)
            }
        except Exception as ex:
            logger.error(f"Error during sleep classification: {ex}")
            return {"state": "AWAKE", "confidence": 0.5, "is_sleeping": False}


import time
from typing import List, Dict

class TemporalTracker:
    def __init__(self, confidence_threshold=0.25, confirmation_frames=3, max_missing_frames=2, alert_cooldown_seconds=10.0):
        self.conf_thresh = confidence_threshold
        self.conf_frames = confirmation_frames
        self.max_missing = max_missing_frames
        self.cooldown = alert_cooldown_seconds
        
        self.candidates = {}
        self.last_alerts = {}

    def update(self, detected_objects: List[Dict], current_time=None) -> List[str]:
        if current_time is None:
            current_time = time.time()
            
        alerts = []
        observed_ids = set()
        
        for obj in detected_objects:
            if obj["conf"] < self.conf_thresh:
                continue
                
            tid = obj["track_id"]
            cls = obj["class"]
            observed_ids.add(tid)
            
            if tid not in self.candidates:
                self.candidates[tid] = {"class": cls, "count": 1, "missing": 0}
            else:
                if self.candidates[tid]["class"] == cls:
                    self.candidates[tid]["count"] += 1
                    self.candidates[tid]["missing"] = 0
                else:
                    self.candidates[tid] = {"class": cls, "count": 1, "missing": 0}
                    
            cand = self.candidates[tid]
            
            if cand["count"] >= self.conf_frames:
                last_time = self.last_alerts.get(cls, -float('inf'))
                if (current_time - last_time) >= self.cooldown:
                    alerts.append(f"{cls.upper()}_DETECTED")
                    self.last_alerts[cls] = current_time

        for tid in list(self.candidates.keys()):
            if tid not in observed_ids:
                self.candidates[tid]["missing"] += 1
                if self.candidates[tid]["missing"] > self.max_missing:
                    del self.candidates[tid]
                    
        return alerts

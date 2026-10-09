import time

class TemporalTracker:
    def __init__(self, confidence_threshold=0.25, confirmation_frames=3, max_missing_frames=2, alert_cooldown_seconds=10.0):
        self.conf_thresh = confidence_threshold
        self.conf_frames = confirmation_frames
        self.max_missing_frames = max_missing_frames
        self.alert_cooldown_seconds = alert_cooldown_seconds
        
        # Tracks current weapon candidates: track_id -> {"class": str, "count": int, "missing": int, "alert_issued": bool}
        self.candidates = {}
        
        # Tracks cooldowns globally per class (or per track if desired, we'll do per class to prevent spam)
        # Assuming if multiple knives appear, if one triggers alert, we might want cooldown for 'knife'
        self.last_alerts = {}

    def update(self, detected_objects, current_time=None):
        """
        Processes tracked objects for a single frame.
        detected_objects: list of dicts: {"track_id": int, "class": str, "conf": float}
        Returns a list of confirmed new alerts.
        """
        if current_time is None:
            current_time = time.time()
            
        alerts = []
        observed_ids = set()
        
        # Process present objects
        for obj in detected_objects:
            if obj["conf"] < self.conf_thresh:
                continue
                
            tid = obj["track_id"]
            cls = obj["class"]
            observed_ids.add(tid)
            
            if tid not in self.candidates:
                self.candidates[tid] = {"class": cls, "count": 1, "missing": 0, "alert_issued": False}
            else:
                if self.candidates[tid]["class"] == cls:
                    self.candidates[tid]["count"] += 1
                    self.candidates[tid]["missing"] = 0
                else:
                    # Identity switch / tracking error -> restart logic
                    self.candidates[tid] = {"class": cls, "count": 1, "missing": 0, "alert_issued": False}
                    
            cand = self.candidates[tid]
            
            # Check if confirmation threshold met
            if cand["count"] >= self.conf_frames:
                last_alert_time = self.last_alerts.get(cls, -float('inf'))
                
                # We issue an alert if we haven't issued one recently
                if (current_time - last_alert_time) >= self.alert_cooldown_seconds:
                    alerts.append(f"{cls.upper()}_DETECTED")
                    self.last_alerts[cls] = current_time
                    cand["alert_issued"] = True

        # Process missing objects
        for tid in list(self.candidates.keys()):
            if tid not in observed_ids:
                self.candidates[tid]["missing"] += 1
                # If object is missing longer than allowed, discard candidate
                if self.candidates[tid]["missing"] > self.max_missing_frames:
                    del self.candidates[tid]
                    
        return alerts

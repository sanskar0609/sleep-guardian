from typing import List, Dict, Optional
from app.weapon.schemas import DetectedObject, BBox, EventStatus, WeaponDetectionResponse
from app.weapon.detector import WeaponDetector
from app.weapon.tracker import TemporalTracker

class WeaponEventSystem:
    def __init__(self, model_path: str):
        self.detector = WeaponDetector(model_path)
        self.tracker = TemporalTracker()
        
    def process_frame(self, frame_numpy) -> WeaponDetectionResponse:
        # Detect & Track
        tracked_objs = self.detector.detect_and_track(frame_numpy)
        
        # Temporal confirmation
        # To strictly follow the "Single Endpoint" architecture testing logic,
        # consecutive calls to this method will share class variable states.
        alerts = self.tracker.update(tracked_objs)
        
        # Build Schema Output
        schema_objects = []
        for obj in tracked_objs:
            box = obj["bbox"]
            schema_objects.append(DetectedObject(
                class_name=obj["class"],
                confidence=round(obj["conf"], 4),
                bbox=BBox(x1=box[0], y1=box[1], x2=box[2], y2=box[3])
            ))
            
        event = None
        if alerts:
            # Picking the first alert if multiple exist simultaneously for the schema representation, 
            # though an array could be better, required schema dictates a single 'event' dictionary.
            event = EventStatus(type=alerts[0], confirmed=True)
            
        is_weapon_detected = len(schema_objects) > 0
        
        return WeaponDetectionResponse(
            weapon_detected=is_weapon_detected,
            objects=schema_objects,
            event=event
        )

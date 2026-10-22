import os
from ultralytics import YOLO

class WeaponDetector:
    def __init__(self, model_path: str):
        # Fallback to YOLO11n if not found (useful for testing/simulation)
        if not os.path.exists(model_path):
            model_path = "yolo11n.pt"
        self.model = YOLO(model_path, task="detect")
        self.names = self.model.names

    def detect_and_track(self, frame_img):
        # We use bytetrack for persistence
        # Since API calls might come frame-by-frame independently, 
        # normally tracker requires state. For an endpoint accepting single images,
        # persisting state is tricky unless tracking is done per-camera session,
        # but we follow standard model.track() usage here.
        results = self.model.track(frame_img, tracker="bytetrack.yaml", persist=True, conf=0.25, iou=0.45, verbose=False)
        
        objects = []
        if len(results) > 0 and results[0].boxes and len(results[0].boxes) > 0:
            boxes = results[0].boxes
            track_ids = boxes.id.int().cpu().tolist() if boxes.id is not None else list(range(1, len(boxes) + 1))
            confidences = boxes.conf.cpu().tolist()
            class_ids = boxes.cls.int().cpu().tolist()
            xyxys = boxes.xyxy.cpu().tolist()
            
            for tid, conf, cid, xyxy in zip(track_ids, confidences, class_ids, xyxys):
                cls_name = self.names.get(cid, str(cid))
                objects.append({
                    "track_id": tid,
                    "class": cls_name,
                    "conf": conf,
                    "bbox": xyxy
                })
        return objects

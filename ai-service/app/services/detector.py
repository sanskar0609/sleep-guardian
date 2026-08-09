import logging
from typing import List
import numpy as np
from ultralytics import YOLO
from app.services.detection_models import Detection, BoundingBox, FrameDetections, OverlapResult

logger = logging.getLogger("app.detector")

class YOLODetector:
    """
    YOLOv11 Detector wrapper to run prediction tasks on frames, filter target
    classes (person, bed, chair), and compute intersection metrics.
    """
    def __init__(self, model_path: str = "yolo11n.pt", conf_threshold: float = 0.25):
        logger.info(f"Initializing YOLO model: '{model_path}' with confidence threshold: {conf_threshold}")
        # Loads YOLOv11 model (auto-downloads if not cached locally)
        self.model = YOLO(model_path)
        self.conf_threshold = conf_threshold
        
        # Target classes in COCO dataset
        self.target_classes = {
            0: "person",
            56: "chair",
            59: "bed"
        }

    def detect(self, frame: np.ndarray, frame_id: int) -> FrameDetections:
        """
        Executes YOLO inference on a single numpy frame, extracting person, bed, and chair objects.
        Returns a structured FrameDetections object.
        """
        # Run ByteTrack persistent tracking task
        results = self.model.track(
            source=frame,
            conf=self.conf_threshold,
            classes=list(self.target_classes.keys()),
            persist=True,
            tracker="bytetrack.yaml",
            verbose=False
        )

        detections = []
        if len(results) > 0:
            result = results[0]
            boxes = result.boxes
            for i in range(len(boxes)):
                cls_id = int(boxes.cls[i].item())
                conf = float(boxes.conf[i].item())
                xyxy = boxes.xyxy[i].cpu().numpy()

                track_id = None
                if boxes.id is not None:
                    track_id = int(boxes.id[i].item())

                class_name = self.target_classes.get(cls_id, "unknown")
                bbox = BoundingBox(
                    xmin=float(xyxy[0]),
                    ymin=float(xyxy[1]),
                    xmax=float(xyxy[2]),
                    ymax=float(xyxy[3])
                )
                
                detections.append(Detection(
                    class_id=cls_id,
                    class_name=class_name,
                    confidence=conf,
                    box=bbox,
                    track_id=track_id
                ))

        # Calculate overlap ratios between people and beds
        overlaps = self._calculate_overlaps(detections)

        return FrameDetections(
            frame_id=frame_id,
            detections=detections,
            overlaps=overlaps
        )

    def _calculate_overlaps(self, detections: List[Detection]) -> List[OverlapResult]:
        """
        Calculates the Intersection-over-Area (IoA) for each (person, bed) pair.
        IoA = Area(Intersection) / Area(Person)
        """
        overlaps = []
        # Separate detected indices
        persons = [(idx, det) for idx, det in enumerate(detections) if det.class_name == "person"]
        beds = [(idx, det) for idx, det in enumerate(detections) if det.class_name == "bed"]

        for p_idx, p_det in persons:
            p_box = p_det.box
            p_area = p_box.area
            if p_area == 0:
                continue

            for b_idx, b_det in beds:
                b_box = b_det.box

                # Compute intersection boundaries
                x1_int = max(p_box.xmin, b_box.xmin)
                y1_int = max(p_box.ymin, b_box.ymin)
                x2_int = min(p_box.xmax, b_box.xmax)
                y2_int = min(p_box.ymax, b_box.ymax)

                # Check if overlap exists
                if x1_int < x2_int and y1_int < y2_int:
                    int_area = (x2_int - x1_int) * (y2_int - y1_int)
                    overlap_ratio = int_area / p_area
                    overlaps.append(OverlapResult(
                        person_idx=p_idx,
                        bed_idx=b_idx,
                        overlap_ratio=overlap_ratio
                    ))

        return overlaps

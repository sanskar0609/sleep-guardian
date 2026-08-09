from pydantic import BaseModel, Field
from typing import List, Optional

class BoundingBox(BaseModel):
    """
    Standard bounding box definition mapping standard XYXY layout coordinates.
    """
    xmin: float
    ymin: float
    xmax: float
    ymax: float

    @property
    def area(self) -> float:
        """
        Computes box area.
        """
        width = self.xmax - self.xmin
        height = self.ymax - self.ymin
        return float(max(0.0, width) * max(0.0, height))

class Detection(BaseModel):
    """
    Structured model holding single object prediction details.
    """
    class_id: int
    class_name: str
    confidence: float
    box: BoundingBox
    track_id: Optional[int] = None

class OverlapResult(BaseModel):
    """
    Holds intersection metrics between a detected person and a detected bed.
    """
    person_idx: int
    bed_idx: int
    overlap_ratio: float  # Intersection area divided by Person bounding box area

class FrameDetections(BaseModel):
    """
    Aggregates all detections and overlaps for a specific video frame.
    """
    frame_id: int
    detections: List[Detection] = Field(default_factory=list)
    overlaps: List[OverlapResult] = Field(default_factory=list)

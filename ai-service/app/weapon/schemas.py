from pydantic import BaseModel
from typing import List, Optional

class BBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float

class DetectedObject(BaseModel):
    class_name: str
    confidence: float
    bbox: BBox

class EventStatus(BaseModel):
    type: str
    confirmed: bool

class WeaponDetectionResponse(BaseModel):
    weapon_detected: bool
    objects: List[DetectedObject]
    event: Optional[EventStatus]

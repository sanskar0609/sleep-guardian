from pydantic import BaseModel, Field
from typing import Optional, Dict, Any

class Event(BaseModel):
    event: str
    camera_id: str
    person_id: Optional[str] = None
    track_id: Optional[str] = None
    timestamp: str
    data: Dict[str, Any] = Field(default_factory=dict)

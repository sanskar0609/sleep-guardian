from pydantic import BaseModel
from typing import Optional

class StartCameraRequest(BaseModel):
    camera_id: str
    source: str

class StartCameraResponse(BaseModel):
    success: bool
    camera_id: str
    status: str

class StopCameraRequest(BaseModel):
    camera_id: str

class StopCameraResponse(BaseModel):
    success: bool
    camera_id: str
    status: str

class CameraStatusResponse(BaseModel):
    camera_id: str
    status: str
    fps: float
    frames_processed: int
    frame_count: int
    last_frame_time: str
    last_error: Optional[str] = None

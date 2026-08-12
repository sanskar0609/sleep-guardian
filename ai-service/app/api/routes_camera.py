from fastapi import APIRouter, Request, Depends
from app.schemas.camera import (
    StartCameraRequest, StartCameraResponse,
    StopCameraRequest, StopCameraResponse,
    CameraStatusResponse
)
from app.services.camera_manager import camera_manager

router = APIRouter(tags=["Camera Management"])

@router.post("/start-camera", response_model=StartCameraResponse)
async def start_camera(request: Request, body: StartCameraRequest) -> dict:
    """
    Spawns a dedicated camera worker thread to process video/camera stream.
    """
    detector = request.app.state.detector
    face_recognizer = request.app.state.face_recognizer
    
    return camera_manager.start_camera(
        camera_id=body.camera_id,
        source=body.source,
        detector=detector,
        face_recognizer=face_recognizer
    )

@router.post("/stop-camera", response_model=StopCameraResponse)
async def stop_camera(body: StopCameraRequest) -> dict:
    """
    Terminates a running camera worker thread and releases resources.
    """
    return camera_manager.stop_camera(camera_id=body.camera_id)

@router.get("/camera/{camera_id}/status", response_model=CameraStatusResponse)
async def get_camera_status(camera_id: str) -> dict:
    """
    Queries real-time execution status, FPS, and frame count for a camera worker.
    """
    return camera_manager.get_status(camera_id=camera_id)

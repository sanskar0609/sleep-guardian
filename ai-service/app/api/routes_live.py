import logging
import urllib.request
import json
import threading
import time
import cv2
from typing import Dict, Any

from fastapi import APIRouter, HTTPException, status, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from app.services.camera_manager import camera_manager
from app.core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/live-camera", tags=["Live Camera"])

class StartLiveCameraRequest(BaseModel):
    url: str

@router.post("/start")
async def start_live_camera(payload: StartLiveCameraRequest, request: Request):
    """
    Start the Android live camera inference natively utilizing the CameraWorker pool.
    Supports continuous Sleep and Safety inferences silently on the backend loop.
    """
    camera_id = "android"
    detector = request.app.state.detector
    face_recognizer = request.app.state.face_recognizer
    
    # Check if duplicate request
    if camera_id in camera_manager.workers:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Live camera is already running."
        )
        
    try:
        # Utilize the singleton manager seamlessly maintaining architectural compliance
        camera_manager.start_camera(
            camera_id=camera_id,
            source=payload.url,
            detector=detector,
            face_recognizer=face_recognizer
        )
        return {"running": True, "source": "android", "message": "Live camera inference started."}
    except Exception as e:
        logger.error(f"Failed to start live camera: {e}")
        raise HTTPException(status_code=500, detail="Failed to initialize OpenCV stream on URL.")

@router.post("/stop")
async def stop_live_camera():
    """
    Stops the android camera inference loop if running.
    """
    camera_id = "android"
    
    if camera_id not in camera_manager.workers:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Live camera is not running."
        )
        
    try:
        camera_manager.stop_camera(camera_id)
        return {"running": False, "source": "android", "message": "Live camera properly stopped"}
    except Exception as e:
        logger.error(f"Failed to stop live camera properly: {e}")
        raise HTTPException(status_code=500, detail="Failed to cleanly destroy camera inference.")

@router.get("/status")
async def live_camera_status():
    """
    Detailed operational metrics preventing leaking IP data visually
    """
    camera_id = "android"
    
    if camera_id in camera_manager.workers:
        worker = camera_manager.workers[camera_id]
        
        # Round fps cleanly preventing massive float outputs
        fps = float(round(worker.fps, 1)) if worker.fps > 0.0 else 0.0
        
        # Determine connection explicitly masking "error" flags from offline logic
        connected = worker.status == "running"
        
        # Grab latest events mapped dynamically for frontend convenience rendering.
        # This prevents the frontend from needing complex historical queries internally.
        from app.services.event_manager import event_manager
        
        sleep_state = "UNKNOWN"
        safety_alert = "No Alert"
        # We loop from the end since we want the most recent
        for event in reversed(event_manager.get_history()):
            if event.camera_id == "android":
                if event.event in ["sleep-started", "wake-up"]:
                    sleep_state = "SLEEPING" if event.event == "sleep-started" else "AWAKE"
                elif event.event in ["fall", "fight", "shout", "KNIFE_DETECTED", "PISTOL_DETECTED"]:
                    safety_alert = event.event

        return {
            "running": True,
            "source": "android",
            "fps": fps,
            "connected": connected,
            "sleep_state": sleep_state,
            "safety_alert": safety_alert
        }
    else:
        return {
            "running": False,
            "source": "android",
            "fps": 0.0,
            "connected": False,
            "sleep_state": "UNKNOWN",
            "safety_alert": "No Alert"
        }

def mjpeg_generator(camera_id: str):
    """
    Generator yielding MJPEG encoded frames from the worker cache continually.
    """
    while True:
        if camera_id not in camera_manager.workers:
            break
            
        worker = camera_manager.workers[camera_id]
        if worker.status not in ["running", "starting"]:
            time.sleep(0.1)
            continue
            
        frame = worker.current_frame
        if frame is None:
            time.sleep(0.1)
            continue
            
        # Encode via OpenCV
        ret, jpeg = cv2.imencode('.jpg', frame)
        if not ret:
            time.sleep(0.1)
            continue
            
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + jpeg.tobytes() + b'\r\n')
               
        time.sleep(0.05) # Prevent CPU spinning giving ~20 FPS limit

@router.get("/stream")
async def live_camera_stream():
    """
    Returns the real-time MJPEG feed securely proxied through FastAPI.
    """
    if "android" not in camera_manager.workers:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Live camera is not running."
        )
    return StreamingResponse(mjpeg_generator("android"), media_type="multipart/x-mixed-replace; boundary=frame")


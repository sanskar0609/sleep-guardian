import logging
import os
import shutil
import time
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, Optional

import cv2
from fastapi import APIRouter, HTTPException, status, Request, UploadFile, File
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.services.camera_manager import camera_manager
from app.services.name_resolver import NameResolver
from app.core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/live-camera", tags=["Live Camera"])

class StartLiveCameraRequest(BaseModel):
    url: str
    camera_id: Optional[str] = "android"

@router.post("/upload-video")
async def upload_video(file: UploadFile = File(...)):
    """
    Upload a video file (.mp4, .avi, .mov) for inference and monitoring.
    """
    try:
        base_dir = Path(__file__).resolve().parent.parent.parent
        target_dir = base_dir / "videos"
        target_dir.mkdir(parents=True, exist_ok=True)

        safe_name = file.filename.replace(" ", "_")
        dest_path = target_dir / safe_name

        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Also place in relative path string format
        rel_path = f"videos/{safe_name}"

        logger.info(f"Video uploaded successfully: {dest_path}")
        return {
            "success": True,
            "filename": safe_name,
            "file_path": rel_path,
            "absolute_path": str(dest_path),
            "message": "Video uploaded successfully"
        }
    except Exception as e:
        logger.error(f"Failed to upload video: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload video file: {str(e)}"
        )

@router.get("/available-videos")
async def get_available_videos():
    """
    Returns list of local video files in videos directories for quick selection.
    """
    base_dir = Path(__file__).resolve().parent.parent.parent
    check_dirs = [base_dir / "videos", base_dir.parent / "videos"]
    videos = []
    seen = set()

    for d in check_dirs:
        if d.exists():
            for p in d.glob("*.*"):
                if p.suffix.lower() in [".mp4", ".avi", ".mov", ".mkv"] and p.name not in seen:
                    # Ignore tiny/stub files (< 1KB)
                    if p.stat().st_size > 1024:
                        seen.add(p.name)
                        videos.append({
                            "name": p.name,
                            "path": f"videos/{p.name}",
                            "size_mb": round(p.stat().st_size / (1024 * 1024), 2)
                        })

    return {"videos": videos}

@router.post("/start")
async def start_live_camera(payload: StartLiveCameraRequest, request: Request):
    """
    Start the live camera or video file inference natively utilizing the CameraWorker pool.
    """
    camera_id = payload.camera_id or "android"
    detector = request.app.state.detector
    face_recognizer = request.app.state.face_recognizer

    # If camera is already running, check if it's already running the requested source
    if camera_id in camera_manager.workers:
        existing_worker = camera_manager.workers[camera_id]
        current_source = getattr(existing_worker, "display_source", getattr(existing_worker, "source", None))
        if existing_worker.status in ["running", "starting"] and current_source == payload.url:
            logger.info(f"Camera {camera_id} is already running with source: {payload.url}. Reusing existing worker.")
            return {
                "running": True,
                "source": payload.url,
                "camera_id": camera_id,
                "message": "Live camera / video inference is already active on this source."
            }
        try:
            logger.info(f"Stopping active camera {camera_id} before restarting with new source: {payload.url}")
            camera_manager.stop_camera(camera_id)
        except Exception as ex:
            logger.warning(f"Error resetting worker: {ex}")

    # Resolve relative video file paths to absolute path for reliable decoding
    source_to_use = payload.url
    is_stream_url = payload.url.startswith("http://") or payload.url.startswith("https://") or payload.url.startswith("rtsp://") or payload.url.isdigit()
    if not is_stream_url:
        base_dir = Path(__file__).resolve().parent.parent.parent
        if (base_dir / payload.url).exists():
            source_to_use = str((base_dir / payload.url).resolve())
        elif (base_dir.parent / payload.url).exists():
            source_to_use = str((base_dir.parent / payload.url).resolve())
        elif Path(payload.url).exists():
            source_to_use = str(Path(payload.url).resolve())

    try:
        camera_manager.start_camera(
            camera_id=camera_id,
            source=source_to_use,
            detector=detector,
            face_recognizer=face_recognizer
        )
        if camera_id in camera_manager.workers:
            camera_manager.workers[camera_id].display_source = payload.url

        return {
            "running": True,
            "source": payload.url,
            "camera_id": camera_id,
            "message": "Live camera / video inference started."
        }
    except Exception as e:
        logger.error(f"Failed to start live camera / video: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to initialize video stream on '{payload.url}': {str(e)}")

@router.post("/stop")
async def stop_live_camera(camera_id: str = "android"):
    """
    Stops the camera inference loop if running.
    """
    target_id = camera_id
    if target_id not in camera_manager.workers and camera_manager.workers:
        target_id = next(iter(camera_manager.workers.keys()))

    if target_id not in camera_manager.workers:
        return {"running": False, "source": target_id, "message": "Live camera is not running."}

    try:
        camera_manager.stop_camera(target_id)
        return {"running": False, "source": target_id, "message": "Live camera properly stopped."}
    except Exception as e:
        logger.error(f"Failed to stop live camera properly: {e}")
        raise HTTPException(status_code=500, detail="Failed to cleanly destroy camera inference.")

@router.get("/status")
async def live_camera_status(camera_id: str = "android"):
    """
    Detailed operational metrics with real-time sleep profile and detected person telemetry.
    """
    target_id = camera_id
    if target_id not in camera_manager.workers and camera_manager.workers:
        target_id = next(iter(camera_manager.workers.keys()))

    if target_id in camera_manager.workers:
        worker = camera_manager.workers[target_id]
        fps = float(round(worker.fps, 1)) if worker.fps > 0.0 else 0.0
        connected = worker.status == "running"

        sleep_state = "AWAKE"
        sleep_duration = 0
        awake_duration = 0
        detected_person = None
        detected_person_id = None

        # 1. Read real-time track sleep states from the running worker
        if hasattr(worker, "sleep_detector") and worker.sleep_detector:
            # Only consider tracks that were updated very recently. A track that has
            # disappeared (ByteTrack ID switch / person left frame) must not keep the
            # global sleep timer running.
            import time as _time
            now_ts = _time.time()
            last_updates = getattr(worker.sleep_detector, "last_update_timestamps", {})
            active_states = {
                tid: st for tid, st in worker.sleep_detector.track_states.items()
                if now_ts - last_updates.get(tid, 0.0) <= 5.0
            }

            # Prefer the most recently updated sleeping track
            sleeping_tracks = [
                tid for tid, st in active_states.items()
                if st in ["SLEEPING", "POSSIBLY_SLEEPING"]
            ]
            is_sleeping = bool(sleeping_tracks)
            if is_sleeping:
                trk_id = max(sleeping_tracks, key=lambda t: last_updates.get(t, 0.0))
                sleep_state = "SLEEPING"
                sleep_duration = int(worker.sleep_detector.get_sleep_duration(trk_id))
                # Preserve the awake time accumulated before sleep onset (live during
                # POSSIBLY_SLEEPING, frozen once SLEEPING is confirmed).
                awake_duration = int(worker.sleep_detector.get_awake_duration(trk_id))

            if not is_sleeping:
                # Active awake track (most recent)
                sleep_state = "AWAKE"
                awake_tracks = [tid for tid, st in active_states.items() if st == "AWAKE"]
                if awake_tracks:
                    trk_id = max(awake_tracks, key=lambda t: last_updates.get(t, 0.0))
                    awake_duration = int(worker.sleep_detector.get_awake_duration(trk_id))
                    sleep_duration = int(worker.sleep_detector.last_sleep_durations.get(trk_id, 0))

            # Find detected resident name and canonical ID
            for trk_id, raw_name in worker.track_identities.items():
                if raw_name and raw_name != "Unknown":
                    canon_id, resolved = NameResolver.resolve_person(raw_name)
                    if resolved and resolved != "Unknown":
                        detected_person = resolved
                        detected_person_id = canon_id
                        break

            # Continuity fallback to last confirmed resident
            if not detected_person and getattr(worker, "last_confirmed_resident_name", None):
                detected_person = worker.last_confirmed_resident_name
                detected_person_id = worker.last_confirmed_resident_id

            if not detected_person and worker.track_names:
                for t_name in worker.track_names.values():
                    if t_name and t_name != "Unknown":
                        detected_person = t_name
                        break

            if not detected_person and len(worker.track_identities) > 0:
                first_trk = list(worker.track_identities.keys())[0]
                detected_person = "Active Person"
                detected_person_id = f"TRACK-{first_trk}"

        # 2. Check recent safety alerts and state fallbacks
        from app.services.event_manager import event_manager
        safety_alert = "No Alert"
        now_utc = datetime.utcnow()
        has_active_tracks = bool(hasattr(worker, "sleep_detector") and worker.sleep_detector and worker.sleep_detector.track_states)

        for event in reversed(event_manager.get_history()):
            if event.camera_id in [target_id, "android"]:
                # Check recent safety alerts (within 30 seconds)
                if safety_alert == "No Alert" and event.event in ["fall", "fight", "shout", "KNIFE_DETECTED", "PISTOL_DETECTED", "FALL", "FIGHT", "SHOUT"]:
                    try:
                        ts_str = event.timestamp.replace("Z", "+00:00")
                        event_dt = datetime.fromisoformat(ts_str).replace(tzinfo=None)
                        if (now_utc - event_dt).total_seconds() <= 30.0:
                            safety_alert = event.event
                    except Exception:
                        safety_alert = event.event

                # Only fallback sleep_state from event history if no active tracks in sleep_detector
                if not has_active_tracks and sleep_state == "AWAKE":
                    if event.event in ["sleep-start", "sleep-started"]:
                        sleep_state = "SLEEPING"
                        break
                    elif event.event == "wake-up":
                        sleep_state = "AWAKE"
                        break

        return {
            "running": True,
            "source": getattr(worker, "display_source", getattr(worker, "source", target_id)),
            "camera_id": target_id,
            "fps": fps,
            "connected": connected,
            "sleep_state": sleep_state,
            "sleep_duration": sleep_duration,
            "awake_duration": awake_duration,
            "detected_person": detected_person or "Monitoring Room...",
            "detected_person_id": detected_person_id or "Auto-Monitored",
            "safety_alert": safety_alert
        }
    else:
        return {
            "running": False,
            "source": target_id,
            "camera_id": target_id,
            "fps": 0.0,
            "connected": False,
            "sleep_state": "STANDBY",
            "sleep_duration": 0,
            "awake_duration": 0,
            "detected_person": None,
            "detected_person_id": None,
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

        ret, jpeg = cv2.imencode('.jpg', frame)
        if not ret:
            time.sleep(0.1)
            continue

        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + jpeg.tobytes() + b'\r\n')

        time.sleep(0.04)  # ~25 FPS limit

@router.get("/stream")
async def live_camera_stream(camera_id: str = "android"):
    """
    Returns the real-time MJPEG feed securely proxied through FastAPI.
    """
    target_id = camera_id
    if target_id not in camera_manager.workers and camera_manager.workers:
        target_id = next(iter(camera_manager.workers.keys()))

    if target_id not in camera_manager.workers:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Live camera is not running."
        )
    return StreamingResponse(mjpeg_generator(target_id), media_type="multipart/x-mixed-replace; boundary=frame")

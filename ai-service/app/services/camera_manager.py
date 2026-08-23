import logging
from typing import Dict
from fastapi import HTTPException, status
from app.services.camera_worker import CameraWorker
from app.services.detector import YOLODetector
from app.services.face_recognizer import FaceRecognizer

logger = logging.getLogger("app.camera_manager")

class CameraManager:
    """
    Coordinates spawning, stopping, reporting, and shutting down multiple CameraWorkers.
    """
    def __init__(self):
        self.workers: Dict[str, CameraWorker] = {}

    def start_camera(self, camera_id: str, source: str, detector: YOLODetector, face_recognizer: FaceRecognizer) -> dict:
        """
        Spawns a new camera worker thread. Raises 409 Conflict if already running.
        """
        if camera_id in self.workers:
            existing_worker = self.workers[camera_id]
            if existing_worker.status in ["starting", "running", "reconnecting"]:
                logger.warning(f"Failed to start camera {camera_id}: already running.")
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Camera {camera_id} is already running."
                )
            # Remove inactive thread worker
            self.stop_camera(camera_id)

        logger.info(f"Spawning CameraWorker {camera_id} (source: {source})...")
        worker = CameraWorker(
            camera_id=camera_id,
            source=source,
            detector=detector,
            face_recognizer=face_recognizer
        )
        self.workers[camera_id] = worker
        worker.start()
        
        return {
            "success": True,
            "camera_id": camera_id,
            "status": "running"
        }

    def stop_camera(self, camera_id: str) -> dict:
        """
        Terminates an active camera worker thread. Raises 404 Not Found if missing.
        """
        if camera_id not in self.workers:
            logger.warning(f"Failed to stop camera {camera_id}: not found.")
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Camera {camera_id} not found."
            )
            
        worker = self.workers[camera_id]
        logger.info(f"Stopping CameraWorker {camera_id}...")
        worker.stop()
        del self.workers[camera_id]
        
        return {
            "success": True,
            "camera_id": camera_id,
            "status": "stopped"
        }

    def get_status(self, camera_id: str) -> dict:
        """
        Returns real-time operational status metrics for a camera. Raises 404 Not Found if missing.
        """
        if camera_id not in self.workers:
            logger.warning(f"Failed to fetch status for {camera_id}: not found.")
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Camera {camera_id} not found."
            )
            
        worker = self.workers[camera_id]
        
        # Round FPS for presentation readability
        rounded_fps = float(round(worker.fps, 1)) if worker.fps > 0.0 else 0.0
        
        return {
            "camera_id": camera_id,
            "status": worker.status,
            "fps": rounded_fps,
            "frames_processed": worker.frames_processed,
            "frame_count": worker.frames_processed,
            "last_frame_time": worker.last_frame_time,
            "last_error": worker.last_error
        }

    def shutdown(self) -> None:
        """
        Terminates all spawned camera threads cleanly.
        """
        logger.info("CameraManager shutdown initiated. Cleaning up all worker threads...")
        active_ids = list(self.workers.keys())
        for camera_id in active_ids:
            try:
                self.stop_camera(camera_id)
            except Exception as e:
                logger.error(f"Error terminating worker {camera_id} on shutdown: {e}")

# Global singleton camera manager instance
camera_manager = CameraManager()

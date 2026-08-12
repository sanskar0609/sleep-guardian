from fastapi import Request

class HealthService:
    """
    Service to compile application health status and model availability.
    """
    @staticmethod
    def get_health(request: Request) -> dict:
        yolo_loaded = False
        face_loaded = False
        
        # Access global detector and face_recognizer instances from FastAPI app state
        if hasattr(request.app.state, "detector") and request.app.state.detector is not None:
            yolo_loaded = True
            
        if hasattr(request.app.state, "face_recognizer") and request.app.state.face_recognizer is not None:
            face_loaded = True
            
        return {
            "status": "ok",
            "service": "sleepguardian-ai",
            "models": {
                "yolo": yolo_loaded,
                "face_recognition": face_loaded,
                "pose": True,
                "sleep_detector": True
            }
        }

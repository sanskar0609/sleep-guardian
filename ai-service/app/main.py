from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.logging_config import setup_logging
from app.api.router import api_router
from app.services.detector import YOLODetector
from app.services.face_recognizer import FaceRecognizer

# Configure global application logging
setup_logging()

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Manages startup and shutdown processes. Loads the YOLOv11 and InsightFace models once into memory.
    """
    # Load YOLO Detector
    app.state.detector = YOLODetector(
        model_path=settings.YOLO_MODEL_PATH,
        conf_threshold=settings.YOLO_CONF_THRESHOLD
    )
    
    # Load Face Recognizer
    app.state.face_recognizer = FaceRecognizer(
        threshold=settings.FACE_RECOGNITION_THRESHOLD
    )
    
    yield
    # Shutdown CameraManager to stop all camera workers on exit
    from app.services.camera_manager import camera_manager
    camera_manager.shutdown()

# Instantiate FastAPI application
app = FastAPI(
    title=settings.APP_NAME,
    description="Python AI microservice for SleepGuardian (YOLO, Face Recognition, MediaPipe)",
    version="0.1.0",
    debug=settings.DEBUG,
    lifespan=lifespan
)

# Configure CORS Middleware
origins = [o.strip() for o in settings.CORS_ORIGINS.split(",")] if settings.CORS_ORIGINS != "*" else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(api_router)

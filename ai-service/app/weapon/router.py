from fastapi import APIRouter, UploadFile, File, HTTPException
import cv2
import numpy as np
from app.weapon.event_manager import WeaponEventSystem
from app.weapon.schemas import WeaponDetectionResponse
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/weapon", tags=["Weapon Pipeline"])

from app.core.config import BASE_DIR

# Dynamically locate weapon detection model relative to BASE_DIR
_candidate_paths = [
    BASE_DIR / "weapon_detection" / "models" / "best.pt",
    BASE_DIR / "weapon_detection" / "runs" / "baseline" / "weights" / "best.pt",
    BASE_DIR / "weapon_detection" / "yolo11n.pt",
    BASE_DIR / "yolo11n.pt",
]
MODEL_PATH = str(next((p for p in _candidate_paths if p.exists()), BASE_DIR / "weapon_detection" / "models" / "best.pt"))

try:
    weapon_system = WeaponEventSystem(MODEL_PATH)
except Exception as e:
    logger.error(f"Failed to initialize weapon system: {str(e)}")
    weapon_system = None


@router.post("/detect", response_model=WeaponDetectionResponse)
async def detect_weapon(file: UploadFile = File(...)):
    """
    Processes a single frame for weapon presence, tracks temporally, and issues alert flags.
    """
    if weapon_system is None:
        raise HTTPException(status_code=503, detail="Weapon model not initialized")
        
    try:
        # Read image
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if img is None:
            raise HTTPException(status_code=400, detail="Invalid image file format.")
            
        # Run inference and temporal tracking sequence
        response = weapon_system.process_frame(img)
        
        return response
        
    except Exception as e:
        logger.error(f"Weapon detection failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

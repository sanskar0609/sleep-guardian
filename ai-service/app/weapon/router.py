from fastapi import APIRouter, UploadFile, File, HTTPException
import cv2
import numpy as np
from app.weapon.event_manager import WeaponEventSystem
from app.weapon.schemas import WeaponDetectionResponse
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/weapon", tags=["Weapon Pipeline"])

# Best configuration initialized statically for the router logic
# For a highly scalable environment, this could live in app.state
# We use the isolated baseline model trained safely separate from Sleep modules.
MODEL_PATH = "e:/collabe project/mega_project/sleep-guardian/ai-service/weapon_detection/runs/baseline/weights/best.pt"

try:
    weapon_system = WeaponEventSystem(MODEL_PATH)
except Exception as e:
    logger.error(f"Failed to intialize weapon system: {str(e)}")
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

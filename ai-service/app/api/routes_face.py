from fastapi import APIRouter, Request, File, Form, UploadFile
from app.services.face_service import FaceService
from app.schemas.face import FaceRegisterResponse, FaceRecognizeResponse

router = APIRouter(tags=["Face Recognition"])

@router.post("/register-face", response_model=FaceRegisterResponse)
async def register_face(
    request: Request,
    person_id: str = Form(...),
    file: UploadFile = File(...)
) -> dict:
    """
    Registers a face embedding from an uploaded image under a unique person_id.
    """
    face_service = FaceService(request.app.state.face_recognizer)
    return face_service.register_face(person_id, file)

@router.post("/recognize", response_model=FaceRecognizeResponse)
async def recognize_face(
    request: Request,
    file: UploadFile = File(...)
) -> dict:
    """
    Analyzes an uploaded image and recognizes any matching registered person.
    """
    face_service = FaceService(request.app.state.face_recognizer)
    return face_service.recognize_face(file)

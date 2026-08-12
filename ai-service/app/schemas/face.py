from pydantic import BaseModel
from typing import Optional

class FaceRegisterResponse(BaseModel):
    success: bool
    person_id: str
    message: str

class FaceRecognizeResponse(BaseModel):
    success: bool
    person_id: Optional[str]
    similarity: float

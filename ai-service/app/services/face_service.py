import os
import tempfile
import cv2
import logging
from fastapi import UploadFile, HTTPException, status
from app.services.face_recognizer import FaceRecognizer

logger = logging.getLogger("app.face_service")

class FaceService:
    """
    Decoupled service handling business logic for face registration and face recognition.
    """
    def __init__(self, recognizer: FaceRecognizer):
        self.recognizer = recognizer

    def register_face(self, person_id: str, file: UploadFile) -> dict:
        """
        Registers a face by creating a temporary file and registering it.
        """
        temp_file_path = None
        try:
            # Create a temporary file to save the uploaded image
            fd, temp_file_path = tempfile.mkstemp(suffix=".jpg")
            os.close(fd)
            
            with open(temp_file_path, "wb") as f:
                content = file.file.read()
                f.write(content)
                
            success_count = self.recognizer.register_person(person_id, [temp_file_path])
            if success_count <= 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Face registration failed. No face detected in the image."
                )
                
            return {
                "success": True,
                "person_id": person_id,
                "message": "Face registered successfully"
            }
        except HTTPException:
            raise
        except Exception as e:
            logger.exception(f"Unexpected error registering face for '{person_id}': {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Face registration failed due to an internal server error."
            )
        finally:
            if temp_file_path and os.path.exists(temp_file_path):
                try:
                    os.remove(temp_file_path)
                except Exception as ex:
                    logger.warning(f"Failed to remove temp registration file: {ex}")

    def recognize_face(self, file: UploadFile) -> dict:
        """
        Runs face detection and matches the largest face against registered embedding templates.
        """
        temp_file_path = None
        try:
            fd, temp_file_path = tempfile.mkstemp(suffix=".jpg")
            os.close(fd)
            
            with open(temp_file_path, "wb") as f:
                content = file.file.read()
                f.write(content)
                
            img = cv2.imread(temp_file_path)
            if img is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid image upload. OpenCV failed to decode the file."
                )
                
            faces = self.recognizer.detect_faces(img)
            if not faces:
                # No face detected
                return {
                    "success": True,
                    "person_id": None,
                    "similarity": 0.0
                }
                
            # Match the largest face detected
            largest_face = max(faces, key=lambda f: (f["bbox"][2] - f["bbox"][0]) * (f["bbox"][3] - f["bbox"][1]))
            name, score = self.recognizer.recognize_face(largest_face["embedding"])
            
            person_id = name if name != "Unknown" else None
            return {
                "success": True,
                "person_id": person_id,
                "similarity": float(round(score, 2))
            }
        except HTTPException:
            raise
        except Exception as e:
            logger.exception(f"Unexpected error recognizing face: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Face recognition failed due to an internal server error."
            )
        finally:
            if temp_file_path and os.path.exists(temp_file_path):
                try:
                    os.remove(temp_file_path)
                except Exception as ex:
                    logger.warning(f"Failed to remove temp recognition file: {ex}")

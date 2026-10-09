import logging
from pathlib import Path
from typing import List, Dict, Tuple, Optional
import numpy as np
import cv2
from insightface.app import FaceAnalysis
from app.services.face_storage import FaceStorage

logger = logging.getLogger("app.face_recognizer")

class FaceRecognizer:
    """
    Wraps InsightFace for feature extraction and similarity comparisons
    """
    def __init__(self, model_name: str = "buffalo_l", threshold: float = 0.50):
        self.threshold = threshold
        
        try:
            logger.info(f"Initializing InsightFace model pack '{model_name}'...")
            # We explicitly disable CPU memory arena to prevent ONNXRuntime 'bad allocation' (OOM) 
            # during initialization on constrained devices.
            provider_opts = [{'enable_cpu_mem_arena': False}]
            self.app = FaceAnalysis(
                name=model_name, 
                providers=['CPUExecutionProvider'], 
                provider_options=provider_opts
            )
            self.app.prepare(ctx_id=-1, det_size=(640, 640))
        except Exception as e:
            logger.error(f"Failed to initialize FaceAnalysis: {e}")
            raise
        
        # Initialize local storage database
        self.storage = FaceStorage()

    def detect_faces(self, frame: np.ndarray) -> List[Dict]:
        """
        Runs face detection and embedding extraction on a frame.
        Returns a list of dictionaries with face details: 'bbox' (list) and 'embedding' (ndarray).
        """
        faces = self.app.get(frame)
        results = []
        for face in faces:
            bbox = face.bbox.tolist()
            embedding = face.embedding
            results.append({
                "bbox": bbox,
                "embedding": embedding
            })
        return results

    def recognize_face(self, embedding: np.ndarray) -> Tuple[str, float]:
        """
        Compares an active embedding against registered faces using cosine similarity.
        Returns the matching person_id (or "Unknown") and the similarity score.
        """
        database = self.storage.load_all()
        if not database:
            return "Unknown", 0.0

        best_match = "Unknown"
        best_score = 0.0

        for person_id, templates in database.items():
            for template in templates:
                score = self._cosine_similarity(embedding, template)
                if score > best_score:
                    best_score = score
                    best_match = person_id

        if best_score >= self.threshold:
            return best_match, best_score
        return "Unknown", best_score

    def register_person(self, person_id: str, image_paths: List[str]) -> int:
        """
        Extracts face embeddings from images and registers them under a person_id.
        Returns the count of successfully registered embeddings.
        """
        success_count = 0
        for path_str in image_paths:
            path = Path(path_str)
            if not path.exists():
                logger.warning(f"Registration image path does not exist: {path}")
                continue

            img = cv2.imread(str(path))
            if img is None:
                logger.warning(f"Failed to read image at: {path}")
                continue

            faces = self.app.get(img)
            if not faces:
                logger.warning(f"No face detected in registration image: {path}")
                continue

            # Select largest face in image to ensure high-quality template
            largest_face = max(faces, key=lambda f: (f.bbox[2] - f.bbox[0]) * (f.bbox[3] - f.bbox[1]))
            self.storage.add_embedding(person_id, largest_face.embedding)
            success_count += 1

        if success_count > 0:
            self.storage.save()
            logger.info(f"Successfully registered {success_count} templates for person '{person_id}'.")
        return success_count

    def _cosine_similarity(self, v1: np.ndarray, v2: np.ndarray) -> float:
        """
        Calculates cosine similarity between two numpy vectors.
        """
        dot = np.dot(v1, v2)
        norm1 = np.linalg.norm(v1)
        norm2 = np.linalg.norm(v2)
        if norm1 == 0.0 or norm2 == 0.0:
            return 0.0
        return float(dot / (norm1 * norm2))

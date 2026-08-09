import pickle
from pathlib import Path
from typing import Dict, List
import numpy as np
import logging

logger = logging.getLogger("app.face_storage")

class FaceStorage:
    """
    Handles local file-based serialization/deserialization of registered face embeddings.
    Embeddings are mapped: person_id -> list of embeddings (512-d arrays).
    """
    def __init__(self, filepath: str = None):
        if filepath is None:
            # Default to data/embeddings.pkl relative to ai-service root
            base_dir = Path(__file__).resolve().parent.parent.parent
            self.filepath = base_dir / "data" / "embeddings.pkl"
        else:
            self.filepath = Path(filepath)
            
        self.filepath.parent.mkdir(parents=True, exist_ok=True)
        self.database: Dict[str, List[np.ndarray]] = {}
        self.load()

    def load(self) -> None:
        """
        Loads the pickled database of embeddings if the file exists.
        """
        if self.filepath.exists():
            try:
                with open(self.filepath, "rb") as f:
                    self.database = pickle.load(f)
                logger.info(f"Loaded registered faces database from: {self.filepath} (Registered people: {list(self.database.keys())})")
            except Exception as e:
                logger.error(f"Failed to load face embeddings file: {e}")
                self.database = {}
        else:
            logger.info(f"Embeddings database file not found. Starting with empty database at: {self.filepath}")
            self.database = {}

    def save(self) -> None:
        """
        Pickles the current database of embeddings.
        """
        try:
            with open(self.filepath, "wb") as f:
                pickle.dump(self.database, f)
            logger.info(f"Saved face embeddings database to: {self.filepath}")
        except Exception as e:
            logger.error(f"Failed to write face embeddings database: {e}")

    def add_embedding(self, person_id: str, embedding: np.ndarray) -> None:
        """
        Appends a face embedding to the list of embeddings for a person_id.
        """
        if person_id not in self.database:
            self.database[person_id] = []
        self.database[person_id].append(embedding)
        logger.info(f"Added new embedding for person '{person_id}'. Current template count: {len(self.database[person_id])}")

    def load_all(self) -> Dict[str, List[np.ndarray]]:
        """
        Returns the dictionary of all registered persons and their embeddings list.
        """
        return self.database

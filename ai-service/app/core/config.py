from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# Base directory representing the ai-service root path
BASE_DIR = Path(__file__).resolve().parent.parent.parent

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

    # FastAPI settings
    APP_NAME: str = "SleepGuardian AI Service"
    APP_ENV: str = "development"
    DEBUG: bool = True
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Backend Event Dispatcher (Spring Boot API)
    BACKEND_EVENT_URL: str = "http://127.0.0.1:8087/api/ai/events"
    BACKEND_SERVICE_KEY: str = "development-secret-key-change-me"
    CORS_ORIGINS: str = "*"

    # Logging setting
    LOG_LEVEL: str = "INFO"

    # YOLO settings
    YOLO_MODEL_PATH: str = "yolo11n.pt"
    YOLO_CONF_THRESHOLD: float = 0.25

    # Face Recognition settings
    FACE_RECOGNITION_THRESHOLD: float = 0.50
    FACE_RECOGNITION_INTERVAL: int = 15

    # Sleep Detection settings
    @property
    def sleep_movement_cooldown(self) -> float:
        return self.SLEEP_MOVEMENT_COOLDOWN

    SLEEP_OVERLAP_THRESHOLD: float = 0.10
    SLEEP_POSTURE_ANGLE_THRESHOLD: float = 30.0
    SLEEP_MOVEMENT_THRESHOLD: float = 0.05
    SLEEP_MOVEMENT_COOLDOWN: float = 10.0
    SLEEP_DURATION_MINUTES: float = 10.0
    SLEEP_DEBOUNCE_SECONDS: float = 5.0

# Global settings instance
settings = Settings()

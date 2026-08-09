import logging
import sys
from app.core.config import settings

def setup_logging() -> None:
    """
    Sets up application-wide logging configuration.
    """
    log_level_str = settings.LOG_LEVEL.upper()
    # Resolve log level, defaulting to INFO if invalid level provided
    log_level = getattr(logging, log_level_str, logging.INFO)

    log_format = "%(asctime)s [%(levelname)s] %(name)s: %(message)s"

    logging.basicConfig(
        level=log_level,
        format=log_format,
        handlers=[
            logging.StreamHandler(sys.stdout)
        ],
        force=True  # Override existing root handler configs if any
    )

    # Set external library levels if they are too noisy
    logging.getLogger("uvicorn").setLevel(logging.INFO)
    logging.getLogger("uvicorn.error").setLevel(logging.INFO)
    logging.getLogger("uvicorn.access").setLevel(logging.INFO)

    logger = logging.getLogger("app")
    logger.info(f"Logging configured successfully at level: {log_level_str}")

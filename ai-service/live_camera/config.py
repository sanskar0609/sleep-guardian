import os
import logging
try:
    from dotenv import load_dotenv
    # Attempt to load from .env file explicitly located near this script if needed,
    # or rely on standard current-directory resolution.
    load_dotenv()
except ImportError:
    logging.warning("python-dotenv not installed. Relying purely on system environment variables.")

# Read the URL or fall back to an empty string indicating missing config
ANDROID_CAMERA_URL = os.environ.get("ANDROID_CAMERA_URL", "")

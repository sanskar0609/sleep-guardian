import cv2
import time
import logging

class AndroidCameraStream:
    def __init__(self, url: str, max_retries: int = 5, retry_delay: float = 2.0):
        if not url:
            raise ValueError("No valid URL provided. Check ANDROID_CAMERA_URL environment configuration.")
        
        self.url = url
        self.max_retries = max_retries
        self.retry_delay = retry_delay
        self.cap = None
        self._is_running = False

    def connect(self) -> bool:
        """Attempt to establish OpenCV connection with the MJPEG / HTTP Stream."""
        logging.info(f"Attempting connection to {self.url}...")
        self.cap = cv2.VideoCapture(self.url)
        
        if not self.cap.isOpened():
            logging.error(f"Failed to connect to video stream at {self.url}.")
            return False
            
        logging.info("Connection established successfully.")
        self._is_running = True
        return True

    def read(self):
        """Read a single frame with graceful reconnection logic."""
        if not self.cap or not self.cap.isOpened():
            if not self._reconnect():
                return False, None
                
        ret, frame = self.cap.read()
        
        if not ret:
            logging.warning("Stream disconnected or dropped frame. Attempting reconnect...")
            if not self._reconnect():
                return False, None
            # Retry one more time after reconnecting
            ret, frame = self.cap.read()
            
        return ret, frame
        
    def _reconnect(self) -> bool:
        """Handles retries for broken feed sequences."""
        self.release()
        for attempt in range(1, self.max_retries + 1):
            logging.info(f"Reconnection attempt {attempt}/{self.max_retries}...")
            if self.connect():
                return True
            time.sleep(self.retry_delay)
            
        logging.error("Exceeded maximum connection retries. Stream dead.")
        return False
        
    def stream(self):
        """A generator returning frames continuously."""
        if not self.cap or not self.cap.isOpened():
            if not self.connect():
                return
                
        while self._is_running:
            ret, frame = self.read()
            if not ret:
                break
            yield frame

    def release(self):
        """Gracefully cleanup hardware resources."""
        self._is_running = False
        if self.cap is not None:
            self.cap.release()
            self.cap = None
        logging.info("Camera resources released.")

import time
import os
import sys
import logging

sys.path.append(os.path.abspath("ai-service"))

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("test_worker")

from app.services.camera_worker import CameraWorker, load_audio_with_av
from app.services.detector import YOLODetector

try:
    print("Initializing YOLO Detector (yolo11n.pt)...")
    detector = YOLODetector()
    
    print("Creating CameraWorker for videos/test1.mp4...")
    worker = CameraWorker(
        camera_id="test-cam",
        source="ai-service/videos/test1.mp4",
        detector=detector
    )
    
    print("Testing audio preloading...")
    if os.path.exists(worker.source):
        worker.audio_data = load_audio_with_av(worker.source, target_sr=22050)
        if worker.audio_data is not None:
            print(f"Loaded {len(worker.audio_data)} audio samples.")
        else:
            print("No audio stream found. Simulator fallback will be used.")
    else:
        print("Video source file not found!")
        
    print("Starting worker dry run for 5 seconds...")
    worker.start()
    time.sleep(5.0)
    
    print("Worker state:")
    print(f"  Status: {worker.status}")
    print(f"  Frames Processed: {worker.frames_processed}")
    print(f"  FPS: {worker.fps:.2f}")
    print(f"  Last Error: {worker.last_error}")
    
    worker.stop()
    print("Done!")
except Exception as e:
    import traceback
    print("Error:", e)
    traceback.print_exc()

import os
import time
import urllib.request
import logging
from pathlib import Path
from fastapi.testclient import TestClient
from app.main import app
from app.services.camera_manager import camera_manager
from app.services.event_manager import event_manager

# Configure validation logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("validate_step7")

def download_test_face(target_path: Path) -> None:
    logger.info("Downloading a test face image...")
    url = "https://raw.githubusercontent.com/opencv/opencv/master/samples/data/lena.jpg"
    try:
        target_path.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(url, target_path)
        logger.info(f"Successfully downloaded test face to: {target_path}")
    except Exception as e:
        logger.error(f"Failed to download test face: {e}")

if __name__ == "__main__":
    print("\n" + "="*50)
    print("STEP 7 API VALIDATION RUNNER")
    print("="*50 + "\n")

    # Define paths
    video_dir = Path("videos")
    john_doe_path = video_dir / "john_doe.jpg"
    test_video_path = video_dir / "test1.mp4"
    
    # Ensure test assets exist
    if not john_doe_path.exists():
        download_test_face(john_doe_path)

    if not test_video_path.exists():
        test_video_path = video_dir / "test.mp4"
        if not test_video_path.exists():
            logger.info("Generating mock video for camera tests...")
            from run_video import generate_mock_video
            generate_mock_video(test_video_path, duration_sec=5, fps=30)

    # Initialize check variables
    health_ok = "FAIL"
    register_ok = "FAIL"
    recognize_ok = "FAIL"
    start_cam_ok = "FAIL"
    status_ok = "FAIL"
    multi_worker_ok = "FAIL"
    isolation_ok = "FAIL"
    reconnect_ok = "FAIL"
    event_gen_ok = "FAIL"
    stop_cam_ok = "FAIL"
    shutdown_ok = "FAIL"

    logger.info("Starting FastAPI application lifespan context...")
    
    # Enter FastAPI application lifespan context to load YOLO/Face models
    with TestClient(app) as client:
        # Test 1: Health endpoint
        logger.info("Verifying GET /health endpoint...")
        try:
            res = client.get("/health")
            if res.status_code == 200:
                data = res.json()
                if (data["status"] == "ok" and 
                    data["models"]["yolo"] is True and 
                    data["models"]["face_recognition"] is True):
                    health_ok = "PASS"
        except Exception as e:
            logger.error(f"Health test failed: {e}")

        # Test 2: Face registration endpoint
        logger.info("Verifying POST /register-face endpoint...")
        try:
            with open(john_doe_path, "rb") as f:
                res = client.post(
                    "/register-face", 
                    data={"person_id": "john_doe"}, 
                    files={"file": ("john_doe.jpg", f, "image/jpeg")}
                )
            if res.status_code == 200:
                data = res.json()
                if data["success"] is True and data["person_id"] == "john_doe":
                    register_ok = "PASS"
        except Exception as e:
            logger.error(f"Face registration test failed: {e}")

        # Test 3: Recognition endpoint
        logger.info("Verifying POST /recognize endpoint...")
        try:
            with open(john_doe_path, "rb") as f:
                res = client.post(
                    "/recognize", 
                    files={"file": ("john_doe.jpg", f, "image/jpeg")}
                )
            if res.status_code == 200:
                data = res.json()
                if data["success"] is True and data["person_id"] == "john_doe" and data["similarity"] >= 0.5:
                    recognize_ok = "PASS"
        except Exception as e:
            logger.error(f"Face recognition test failed: {e}")

        # Test 4: Start camera endpoint
        logger.info("Verifying POST /start-camera endpoint...")
        try:
            res = client.post(
                "/start-camera", 
                json={"camera_id": "cam-001", "source": str(test_video_path)}
            )
            if res.status_code == 200:
                data = res.json()
                if data["success"] is True and data["camera_id"] == "cam-001" and data["status"] == "running":
                    start_cam_ok = "PASS"
        except Exception as e:
            logger.error(f"Start camera test failed: {e}")

        # Test 5: Camera status endpoint
        logger.info("Verifying GET /camera/{camera_id}/status endpoint...")
        try:
            # Poll camera status to give the worker thread time to initialize AI components and process first frame
            for _ in range(12):
                time.sleep(0.5)
                res = client.get("/camera/cam-001/status")
                if res.status_code == 200:
                    data = res.json()
                    if (data["camera_id"] == "cam-001" and 
                        data["status"] in ["running", "starting"] and 
                        data["frames_processed"] > 0):
                        status_ok = "PASS"
                        break
        except Exception as e:
            logger.error(f"Camera status test failed: {e}")

        # Test 6: Multiple camera workers
        logger.info("Verifying multiple camera workers support...")
        try:
            res = client.post(
                "/start-camera", 
                json={"camera_id": "cam-002", "source": str(test_video_path)}
            )
            if res.status_code == 200:
                data = res.json()
                if data["success"] is True and len(camera_manager.workers) == 2:
                    multi_worker_ok = "PASS"
        except Exception as e:
            logger.error(f"Multiple camera workers test failed: {e}")

        # Test 7: Camera isolation
        logger.info("Verifying camera worker thread isolation...")
        try:
            res = client.post("/stop-camera", json={"camera_id": "cam-001"})
            if res.status_code == 200:
                data = res.json()
                if (data["success"] is True and 
                    "cam-001" not in camera_manager.workers and 
                    "cam-002" in camera_manager.workers):
                    isolation_ok = "PASS"
        except Exception as e:
            logger.error(f"Camera isolation test failed: {e}")

        # Test 8: Camera reconnection
        logger.info("Verifying camera connection failure/reconnection handling...")
        try:
            res = client.post(
                "/start-camera", 
                json={"camera_id": "cam-reconnect", "source": "videos/non_existent.mp4"}
            )
            if res.status_code == 200:
                time.sleep(1.0)  # Wait for thread to fail connection
                res_status = client.get("/camera/cam-reconnect/status")
                if res_status.status_code == 200:
                    data = res_status.json()
                    if data["status"] in ["offline", "reconnecting", "error"]:
                        reconnect_ok = "PASS"
        except Exception as e:
            logger.error(f"Camera reconnection test failed: {e}")

        # Test 9: Event generation
        logger.info("Verifying EventManager event generation...")
        try:
            history = event_manager.get_history()
            offline_events = [ev for ev in history if ev.event == "camera-offline" and ev.camera_id == "cam-reconnect"]
            if len(offline_events) > 0:
                event_gen_ok = "PASS"
        except Exception as e:
            logger.error(f"Event generation test failed: {e}")

        # Test 10: Stop camera endpoint
        logger.info("Verifying POST /stop-camera endpoint...")
        try:
            res_stop2 = client.post("/stop-camera", json={"camera_id": "cam-002"})
            res_stop_rec = client.post("/stop-camera", json={"camera_id": "cam-reconnect"})
            if res_stop2.status_code == 200 and res_stop_rec.status_code == 200:
                if len(camera_manager.workers) == 0:
                    stop_cam_ok = "PASS"
        except Exception as e:
            logger.error(f"Stop camera test failed: {e}")

        # Prep for shutdown test by spawning a camera worker inside context
        client.post("/start-camera", json={"camera_id": "cam-shutdown", "source": str(test_video_path)})

    # Exited lifespan context, shutdown hook in main.py should have completed
    logger.info("Lifespan context closed. Verifying graceful shutdown...")
    if len(camera_manager.workers) == 0:
        shutdown_ok = "PASS"

    # Compile result statuses
    step7_passed = (
        health_ok == "PASS" and
        register_ok == "PASS" and
        recognize_ok == "PASS" and
        start_cam_ok == "PASS" and
        status_ok == "PASS" and
        multi_worker_ok == "PASS" and
        isolation_ok == "PASS" and
        reconnect_ok == "PASS" and
        event_gen_ok == "PASS" and
        stop_cam_ok == "PASS" and
        shutdown_ok == "PASS"
    )

    # Output formatted report
    print("\nSTEP 7 API VALIDATION")
    print("=====================\n")
    print(f"Health endpoint: {health_ok}")
    print(f"Face registration endpoint: {register_ok}")
    print(f"Recognition endpoint: {recognize_ok}")
    print(f"Start camera endpoint: {start_cam_ok}")
    print(f"Camera status endpoint: {status_ok}")
    print(f"Multiple camera workers: {multi_worker_ok}")
    print(f"Camera isolation: {isolation_ok}")
    print(f"Camera reconnection: {reconnect_ok}")
    print(f"Event generation: {event_gen_ok}")
    print(f"Stop camera endpoint: {stop_cam_ok}")
    print(f"Graceful shutdown: {shutdown_ok}\n")
    
    print("FINAL RESULT")
    print("============\n")
    print(f"STEP 7: {'PASS' if step7_passed else 'FAIL'}\n")

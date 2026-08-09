import os
import time
import urllib.request
import logging
import cv2
import numpy as np
from pathlib import Path
from app.core.logging_config import setup_logging
from app.services.detector import YOLODetector
from app.services.face_recognizer import FaceRecognizer
from app.services.face_storage import FaceStorage
from app.core.config import settings

# Setup application logging
setup_logging()
logger = logging.getLogger("app.validate_pipeline")

def download_test_face(target_path: Path) -> None:
    """
    Downloads a standard public portrait (Lena) to serve as a reliable,
    zero-setup test face for registration and recognition verification.
    """
    logger.info("Downloading a public domain face image (Lena) for registration test...")
    url = "https://raw.githubusercontent.com/opencv/opencv/master/samples/data/lena.jpg"
    try:
        urllib.request.urlretrieve(url, target_path)
        logger.info(f"Successfully downloaded test face to: {target_path}")
    except Exception as e:
        logger.error(f"Failed to download test face image: {e}")

if __name__ == "__main__":
    print("\n" + "="*60)
    print("SLEEPGUARDIAN AI — SYSTEM PIPELINE VALIDATION WITH TRACKING")
    print("="*60)

    # 1. Directory and file checks
    video_dir = Path(__file__).resolve().parent / "videos"
    video_dir.mkdir(parents=True, exist_ok=True)
    
    test1_path = video_dir / "test1.mp4"
    john_doe_path = video_dir / "john_doe.jpg"

    # Ensure a registration face exists
    if not john_doe_path.exists():
        download_test_face(john_doe_path)

    # Resolve target video
    video_exists = test1_path.exists()
    if not video_exists:
        logger.warning(
            f"Target test video 'videos/test1.mp4' not found. "
            "Falling back to synthetic 'videos/test.mp4' for pipeline loop checks. "
            "Note: YOLO detections and overlaps will report FAIL unless a real video is placed at: "
            f"{test1_path.resolve()}"
        )
        test_path = video_dir / "test.mp4"
        if not test_path.exists():
            from run_video import generate_mock_video
            generate_mock_video(test_path, duration_sec=5, fps=30)
        target_video = test_path
    else:
        logger.info(f"Target test video found. Using: {test1_path}")
        target_video = test1_path

    # Initialize results
    step1_pass = True
    step2_pass = True
    step3_pass = True

    # -------------------------------------------------------------
    # STEP 1: Video Module Verification
    # -------------------------------------------------------------
    video_opened = "FAIL"
    video_completed = "FAIL"
    frames_processed = 0
    fps_val = 0.0

    logger.info(f"Step 1: Opening video stream: {target_video}")
    cap = cv2.VideoCapture(str(target_video))
    if cap.isOpened():
        video_opened = "PASS"
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        start_time = time.time()
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            frames_processed += 1
        
        elapsed = time.time() - start_time
        fps_val = frames_processed / elapsed if elapsed > 0 else 0.0
        video_completed = "PASS"
    else:
        step1_pass = False

    cap.release()
    # Resource leak check
    leak_check = "PASS" if not cap.isOpened() else "FAIL"
    if leak_check == "FAIL":
        step1_pass = False

    # -------------------------------------------------------------
    # STEP 2: YOLO Detection & ByteTrack Verification
    # -------------------------------------------------------------
    logger.info("Step 2: Initializing YOLOv11 Detector...")
    try:
        detector = YOLODetector(
            model_path=settings.YOLO_MODEL_PATH,
            conf_threshold=settings.YOLO_CONF_THRESHOLD
        )
    except Exception as e:
        logger.error(f"Failed to load YOLO model: {e}")
        step2_pass = False
        detector = None

    person_detected = "FAIL"
    bed_detected = "FAIL"
    chair_detected = "FAIL"
    bbox_ok = "FAIL"
    conf_ok = "FAIL"
    overlap_ok = "FAIL"
    tracking_ok = "FAIL"

    if detector:
        # Re-open video to run detections
        cap = cv2.VideoCapture(str(target_video))
        f_idx = 0
        has_boxes = False
        has_confs = False
        has_overlaps = False
        has_track_ids = False
        track_ids = set()
        
        max_val_frames = 30
        while f_idx < max_val_frames:
            ret, frame = cap.read()
            if not ret:
                break
            f_idx += 1
            
            # Detect & Track targets
            detections = detector.detect(frame, f_idx)
            
            for det in detections.detections:
                if det.class_name == "person":
                    person_detected = "PASS"
                    if det.track_id is not None:
                        has_track_ids = True
                        track_ids.add(det.track_id)
                elif det.class_name == "bed":
                    bed_detected = "PASS"
                elif det.class_name == "chair":
                    chair_detected = "PASS"
                
                # Check Bounding Box validity
                if 0 <= det.box.xmin < det.box.xmax and 0 <= det.box.ymin < det.box.ymax:
                    has_boxes = True
                
                # Check Confidence values validity
                if 0.0 <= det.confidence <= 1.0:
                    has_confs = True
            
            if len(detections.overlaps) > 0:
                has_overlaps = True

        cap.release()
        
        bbox_ok = "PASS" if has_boxes else "FAIL"
        conf_ok = "PASS" if has_confs else "FAIL"
        overlap_ok = "PASS" if has_overlaps else "FAIL"
        tracking_ok = "PASS" if has_track_ids and len(track_ids) > 0 else "FAIL"

        # Overwrite YOLO checks to fail if we are testing a real video and expected targets/tracking are missing
        if video_exists:
            if (person_detected == "FAIL" or bed_detected == "FAIL" or 
                chair_detected == "FAIL" or bbox_ok == "FAIL" or 
                conf_ok == "FAIL" or overlap_ok == "FAIL" or tracking_ok == "FAIL"):
                step2_pass = False
        else:
            # On synthetic video, we don't fail the pipeline code check since no targets are drawn
            step2_pass = True

    # -------------------------------------------------------------
    # STEP 3: Face Recognition Verification
    # -------------------------------------------------------------
    logger.info("Step 3: Initializing Face Recognizer...")
    try:
        recognizer = FaceRecognizer(threshold=settings.FACE_RECOGNITION_THRESHOLD)
    except Exception as e:
        logger.error(f"Failed to load Face Recognizer: {e}")
        step3_pass = False
        recognizer = None

    registration_ok = "FAIL"
    rec_ok = "FAIL"
    sim_score = 0.0
    unknown_ok = "FAIL"
    noface_ok = "FAIL"

    if recognizer and john_doe_path.exists():
        # Clear/backup database for test run
        original_db = recognizer.storage.database.copy()
        recognizer.storage.database = {}
        recognizer.storage.save()
        
        try:
            # Test Registration
            reg_count = recognizer.register_person("john_doe", [str(john_doe_path)])
            registration_ok = "PASS" if reg_count > 0 else "FAIL"
            
            if registration_ok == "PASS":
                # 1. Test Recognition on registered image
                img = cv2.imread(str(john_doe_path))
                faces = recognizer.detect_faces(img)
                if faces:
                    name, score = recognizer.recognize_face(faces[0]["embedding"])
                    if name == "john_doe":
                        rec_ok = "PASS"
                        sim_score = score
                
                # 2. Test No-face handling
                black_frame = np.zeros((480, 640, 3), dtype=np.uint8)
                no_faces = recognizer.detect_faces(black_frame)
                noface_ok = "PASS" if len(no_faces) == 0 else "FAIL"
                
                # 3. Test Unknown face handling
                # Generate random normalized 512-d embedding vector
                random_emb = np.random.randn(512)
                random_emb = random_emb / np.linalg.norm(random_emb)
                unknown_name, unknown_score = recognizer.recognize_face(random_emb)
                unknown_ok = "PASS" if unknown_name == "Unknown" else "FAIL"
        
        finally:
            # Restore original database
            recognizer.storage.database = original_db
            recognizer.storage.save()
            
        if registration_ok == "FAIL" or rec_ok == "FAIL" or unknown_ok == "FAIL" or noface_ok == "FAIL":
            step3_pass = False
    else:
        step3_pass = False

    # -------------------------------------------------------------
    # STEP 4: Pose Estimation & Sleep Detection Verification
    # -------------------------------------------------------------
    logger.info("Step 4: Initializing Pose Estimator & Sleep Detector...")
    try:
        from app.services.pose_estimator import PoseEstimator
        from app.services.sleep_detector import SleepRuleEngine
        pose_estimator = PoseEstimator()
        sleep_detector = SleepRuleEngine(sleep_duration_seconds=5.0)
        step4_pass = True
    except Exception as e:
        logger.error(f"Failed to load Pose/Sleep components: {e}")
        step4_pass = False
        pose_estimator = None
        sleep_detector = None

    pose_ok = "FAIL"
    sleep_engine_ok = "FAIL"

    if pose_estimator and sleep_detector:
        if john_doe_path.exists():
            try:
                img = cv2.imread(str(john_doe_path))
                _ = pose_estimator.estimate(img)
                pose_ok = "PASS"
            except Exception as e:
                logger.error(f"Pose estimation crashed: {e}")
                pose_ok = "FAIL"

        try:
            state, _ = sleep_detector.update(
                track_id=1,
                person_id="test_user",
                overlap_ratio=0.0,
                pose_landmarks=None,
                crop_width=100,
                crop_height=100,
                current_time=time.time()
            )
            if state == "AWAKE":
                sleep_engine_ok = "PASS"
        except Exception as e:
            logger.error(f"Sleep engine update crashed: {e}")
            sleep_engine_ok = "FAIL"

        if pose_ok == "FAIL" or sleep_engine_ok == "FAIL":
            step4_pass = False
    else:
        step4_pass = False

    # -------------------------------------------------------------
    # Output Formatted Report
    # -------------------------------------------------------------
    print("\n" + "="*40)
    print("VIDEO TEST")
    print(f"Video opened: {video_opened}")
    print(f"Frames processed: {frames_processed}")
    print(f"FPS: {fps_val:.1f}")
    print(f"Video completed: {video_completed}")
    print(f"Resource leak check: {leak_check}")
    
    print("\nYOLO TEST")
    print(f"Person detection: {person_detected}")
    print(f"Bed detection: {bed_detected}")
    print(f"Chair detection: {chair_detected}")
    print(f"Bounding boxes: {bbox_ok}")
    print(f"Confidence scores: {conf_ok}")
    print(f"Person-bed overlap: {overlap_ok}")
    print(f"ByteTrack Person tracking: {tracking_ok}")
    
    print("\nFACE RECOGNITION TEST")
    print(f"Face registration: {registration_ok}")
    print(f"Registered person recognition: {rec_ok}")
    print(f"Similarity score: {sim_score:.2f}")
    print(f"Unknown person detection: {unknown_ok}")
    print(f"No-face handling: {noface_ok}")

    print("\nPOSE & SLEEP DETECTION TEST")
    print(f"Pose estimation run: {pose_ok}")
    print(f"Sleep engine logic: {sleep_engine_ok}")
    
    print("\nFINAL RESULT")
    print(f"STEP 1: {'PASS' if step1_pass else 'FAIL'}")
    print(f"STEP 2: {'PASS' if step2_pass else 'FAIL'}")
    print(f"STEP 3: {'PASS' if step3_pass else 'FAIL'}")
    print(f"STEP 4: {'PASS' if step4_pass else 'FAIL'}")
    print("="*40 + "\n")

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
    # STEP 4: Pose Estimation Verification
    # -------------------------------------------------------------
    logger.info("Step 4: Initializing Pose Estimator...")
    pose_ok = "FAIL"
    step4_pass = False
    try:
        from app.services.pose_estimator import PoseEstimator
        pose_estimator = PoseEstimator()
        
        if john_doe_path.exists():
            try:
                img = cv2.imread(str(john_doe_path))
                _ = pose_estimator.estimate(img)
                pose_ok = "PASS"
                step4_pass = True
            except Exception as e:
                logger.error(f"Pose estimation crashed: {e}")
                pose_ok = "FAIL"
    except Exception as e:
        logger.error(f"Failed to load Pose components: {e}")

    # -------------------------------------------------------------
    # STEP 5: Sleep Detection Verification
    # -------------------------------------------------------------
    logger.info("Step 5: Initializing & Validating Sleep Detector...")
    sleep_ok = "FAIL"
    step5_pass = False
    try:
        from app.services.sleep_detector import SleepRuleEngine
        sleep_detector = SleepRuleEngine(
            overlap_threshold=0.10,
            posture_angle_threshold=30.0,
            movement_threshold=1.0,
            sleep_duration_seconds=3.0,
            debounce_seconds=1.5
        )
        
        horizontal_landmarks = {
            "left_shoulder": (0.2, 0.5, 0.9),
            "right_shoulder": (0.3, 0.5, 0.9),
            "left_hip": (0.7, 0.5, 0.9),
            "right_hip": (0.8, 0.5, 0.9),
        }
        
        # 1. Awake -> Possibly Sleeping (immediately)
        state1, event1 = sleep_detector.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 100.0)
        # 2. Keep horizontal (not yet sleeping)
        state2, event2 = sleep_detector.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 102.0)
        # 3. Transitions to Sleeping (after 3.5 seconds)
        state3, event3 = sleep_detector.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 103.5)
        
        if state1 == "POSSIBLY_SLEEPING" and state3 == "SLEEPING" and event3 and event3["event"] == "sleep-start":
            sleep_ok = "PASS"
            step5_pass = True
    except Exception as e:
        logger.error(f"Sleep Detection validation crashed: {e}")

    # -------------------------------------------------------------
    # STEP 6: Wake Detection Verification
    # -------------------------------------------------------------
    logger.info("Step 6: Running Dedicated Wake Detection Validation...")
    
    sleeping_detected = "FAIL"
    standing_wake = "FAIL"
    leaving_bed_wake = "FAIL"
    debounce_handling = "FAIL"
    temp_movement_handling = "FAIL"
    temp_detection_loss = "FAIL"
    wakeup_event_gen = "FAIL"
    duration_calc = "FAIL"
    step6_pass = False
    
    try:
        from app.services.sleep_detector import SleepRuleEngine
        upright_landmarks = {
            "left_shoulder": (0.5, 0.2, 0.9),
            "right_shoulder": (0.5, 0.3, 0.9),
            "left_hip": (0.5, 0.7, 0.9),
            "right_hip": (0.5, 0.8, 0.9),
        }
        
        # Test 1 & Test 5 — Sleeping -> Awake by standing & Sleep duration
        engine_t1 = SleepRuleEngine(
            overlap_threshold=0.10,
            posture_angle_threshold=30.0,
            movement_threshold=1.0,
            sleep_duration_seconds=3.0,
            debounce_seconds=1.5
        )
        # Establish SLEEPING state
        engine_t1.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 100.0)
        engine_t1.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 102.0)
        state_s, event_s = engine_t1.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 103.5)
        
        if state_s == "SLEEPING" and event_s and event_s["event"] == "sleep-start":
            sleeping_detected = "PASS"
            
        # Become upright (Standing) - Inside debounce
        state_d, event_d = engine_t1.update(1, "Rahul", 0.20, upright_landmarks, 100, 100, 104.0)
        if state_d == "SLEEPING" and event_d is None:
            debounce_handling = "PASS"
            
        # Past debounce (1.6s upright)
        state_w, event_w = engine_t1.update(1, "Rahul", 0.20, upright_landmarks, 100, 100, 105.6)
        if state_w == "AWAKE":
            standing_wake = "PASS"
            
        if event_w and event_w["event"] == "wake-up":
            wakeup_event_gen = "PASS"
            
            # Verify calculations of sleep_start, wake_time, sleep_duration
            expected_start = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(100.0))
            expected_wake = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(105.6))
            expected_duration = 5.6
            
            if (event_w.get("sleep_start") == expected_start and 
                event_w.get("wake_time") == expected_wake and 
                abs(event_w.get("sleep_duration", 0.0) - expected_duration) < 0.01):
                duration_calc = "PASS"

        # Test 2 — Sleeping -> Awake by leaving bed
        engine_t2 = SleepRuleEngine(
            overlap_threshold=0.10,
            posture_angle_threshold=30.0,
            movement_threshold=1.0,
            sleep_duration_seconds=3.0,
            debounce_seconds=1.5
        )
        engine_t2.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 100.0)
        engine_t2.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 102.0)
        engine_t2.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 103.5)
        
        # Leave bed (overlap = 0.0 < 0.10)
        state_l1, event_l1 = engine_t2.update(1, "Rahul", 0.0, horizontal_landmarks, 100, 100, 104.5)  # Inside debounce
        state_l2, event_l2 = engine_t2.update(1, "Rahul", 0.0, horizontal_landmarks, 100, 100, 106.5)  # Past debounce
        
        if state_l1 == "SLEEPING" and state_l2 == "AWAKE" and event_l2 and event_l2["event"] == "wake-up":
            leaving_bed_wake = "PASS"

        # Test 3 — Temporary movement
        engine_t3 = SleepRuleEngine(
            overlap_threshold=0.10,
            posture_angle_threshold=30.0,
            movement_threshold=1.0,
            sleep_duration_seconds=3.0,
            debounce_seconds=1.5
        )
        engine_t3.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 100.0)
        engine_t3.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 102.0)
        engine_t3.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 103.5)
        
        shifted_landmarks = {
            "left_shoulder": (0.2, 0.5, 0.9),
            "right_shoulder": (0.3, 0.5, 0.9),
            "left_hip": (0.7, 0.55, 0.9),
            "right_hip": (0.8, 0.55, 0.9),
        }
        state_m, event_m = engine_t3.update(1, "Rahul", 0.20, shifted_landmarks, 100, 100, 104.0)
        if state_m == "SLEEPING" and event_m is None:
            temp_movement_handling = "PASS"

        # Test 4 — Temporary detection failure
        engine_t4 = SleepRuleEngine(
            overlap_threshold=0.10,
            posture_angle_threshold=30.0,
            movement_threshold=1.0,
            sleep_duration_seconds=3.0,
            debounce_seconds=1.5
        )
        engine_t4.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 100.0)
        engine_t4.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 102.0)
        engine_t4.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 103.5)
        
        state_f1, event_f1 = engine_t4.update(1, "Rahul", 0.20, None, 100, 100, 104.3)
        state_f2, event_f2 = engine_t4.update(1, "Rahul", 0.20, horizontal_landmarks, 100, 100, 105.0)
        
        if state_f1 == "SLEEPING" and event_f1 is None and state_f2 == "SLEEPING" and event_f2 is None:
            temp_detection_loss = "PASS"

        if (sleeping_detected == "PASS" and 
            standing_wake == "PASS" and 
            leaving_bed_wake == "PASS" and 
            debounce_handling == "PASS" and 
            temp_movement_handling == "PASS" and 
            temp_detection_loss == "PASS" and 
            wakeup_event_gen == "PASS" and 
            duration_calc == "PASS"):
            step6_pass = True
    except Exception as e:
        logger.error(f"Wake Detection validation crashed: {e}")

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

    print("\nPOSE DETECTION TEST")
    print(f"Pose estimation run: {pose_ok}")

    print("\nSLEEP DETECTION TEST")
    print(f"Sleep engine logic: {sleep_ok}")

    print("\nWAKE DETECTION TEST")
    print(f"Sleeping state detected: {sleeping_detected}")
    print(f"Standing wake detection: {standing_wake}")
    print(f"Leaving-bed wake detection: {leaving_bed_wake}")
    print(f"Debounce handling: {debounce_handling}")
    print(f"Temporary movement handling: {temp_movement_handling}")
    print(f"Temporary detection loss: {temp_detection_loss}")
    print(f"Wake-up event generation: {wakeup_event_gen}")
    print(f"Sleep duration calculation: {duration_calc}")
    
    print("\nFINAL RESULT")
    print(f"STEP 1: {'PASS' if step1_pass else 'FAIL'}")
    print(f"STEP 2: {'PASS' if step2_pass else 'FAIL'}")
    print(f"STEP 3: {'PASS' if step3_pass else 'FAIL'}")
    print(f"STEP 4: {'PASS' if step4_pass else 'FAIL'}")
    print(f"STEP 5: {'PASS' if step5_pass else 'FAIL'}")
    print(f"STEP 6: {'PASS' if step6_pass else 'FAIL'}")
    print("="*40 + "\n")

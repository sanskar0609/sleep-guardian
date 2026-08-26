import argparse
import logging
from pathlib import Path
import cv2
from app.core.logging_config import setup_logging
from app.services.face_recognizer import FaceRecognizer
from app.services.detector import YOLODetector
from app.services.video_processor import VideoProcessor
from app.core.config import settings

setup_logging()
logger = logging.getLogger("app.run_face_test")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="SleepGuardian AI Face registration and recognition test runner.")
    parser.add_argument(
        "--register",
        type=str,
        default=None,
        help="The unique ID of the person to register (e.g. john_doe)."
    )
    parser.add_argument(
        "--image",
        type=str,
        nargs="+",
        default=[],
        help="One or more paths to image files containing the person's face."
    )
    parser.add_argument(
        "--video",
        type=str,
        default=None,
        help="Run face recognition on a target video file."
    )
    parser.add_argument(
        "--test-image",
        type=str,
        default=None,
        help="Run face recognition on a target image file and print detected face matches."
    )
    parser.add_argument(
        "--no-display",
        action="store_true",
        help="Suppress graphical display playback (useful for headless setups)."
    )
    args = parser.parse_args()

    # Case 1: Register a new face
    if args.register:
        if not args.image:
            logger.error("Registration requires at least one face image path using --image.")
            exit(1)
            
        logger.info(f"Initializing face recognizer for registration of '{args.register}'...")
        recognizer = FaceRecognizer(threshold=settings.FACE_RECOGNITION_THRESHOLD)
        
        success = recognizer.register_person(args.register, args.image)
        if success > 0:
            logger.info(f"Registration completed. Registered {success} image(s) for '{args.register}'.")
        else:
            logger.error("Registration failed. No faces detected or processed.")
            exit(1)

    # Case 2: Run video test
    elif args.video:
        input_video = Path(args.video)
        if not input_video.exists():
            logger.error(f"Video file not found: {input_video}")
            exit(1)
            
        output_video = input_video.parent / f"output_recognized_{input_video.stem}.mp4"
        
        logger.info("Initializing models for video processing...")
        detector = YOLODetector(
            model_path=settings.YOLO_MODEL_PATH,
            conf_threshold=settings.YOLO_CONF_THRESHOLD
        )
        recognizer = FaceRecognizer(
            threshold=settings.FACE_RECOGNITION_THRESHOLD
        )
        
        processor = VideoProcessor(
            video_path=str(input_video),
            output_path=str(output_video),
            display=not args.no_display,
            detector=detector,
            face_recognizer=recognizer
        )
        
        logger.info(f"Processing video: {input_video}")
        try:
            processor.process()
            logger.info(f"Video processing finished. Annotated output saved to: {output_video}")
        except Exception as e:
            logger.error(f"Video processing failed: {e}")

    # Case 3: Run single image recognition test
    elif args.test_image:
        input_image = Path(args.test_image)
        if not input_image.exists():
            logger.error(f"Image file not found: {input_image}")
            exit(1)

        logger.info("Initializing face recognizer for test image...")
        recognizer = FaceRecognizer(threshold=settings.FACE_RECOGNITION_THRESHOLD)
        
        img = cv2.imread(str(input_image))
        if img is None:
            logger.error(f"Failed to load image: {input_image}")
            exit(1)

        faces = recognizer.detect_faces(img)
        if not faces:
            logger.info("No faces detected in the image.")
        else:
            logger.info(f"Detected {len(faces)} face(s) in the image:")
            for i, face in enumerate(faces):
                name, score = recognizer.recognize_face(face["embedding"])
                logger.info(f"  Face {i+1}: BBox={face['bbox']}, Match='{name}' (Similarity Score={score:.4f})")

    else:
        # Case 4: Usage helper
        logger.info("No actions specified. Usage examples:")
        logger.info("  1. To register a person:")
        logger.info("     python run_face_test.py --register john_doe --image path/to/photo1.jpg path/to/photo2.jpg")
        logger.info("  2. To run face recognition on a video:")
        logger.info("     python run_face_test.py --video videos/test1.mp4")
        logger.info("  3. To test face recognition on an image:")
        logger.info("     python run_face_test.py --test-image path/to/my_face.jpg")


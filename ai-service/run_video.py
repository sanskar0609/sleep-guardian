import argparse
import numpy as np
import cv2
import logging
from pathlib import Path
from app.core.logging_config import setup_logging
from app.services.video_processor import VideoProcessor
from app.services.detector import YOLODetector
from app.core.config import settings

# Setup application logging
setup_logging()
logger = logging.getLogger("app.run_video")

def generate_mock_video(output_path: Path, duration_sec: int = 5, fps: int = 30) -> None:
    """
    Generates a synthetic MP4 test video with a bouncing colored ball and grid overlays.
    This ensures that verification can run immediately without requiring external video downloads.
    """
    logger.info(f"Generating synthetic mock video at: {output_path}")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    width, height = 640, 480
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(str(output_path), fourcc, float(fps), (width, height))
    
    num_frames = duration_sec * fps
    
    # Bouncing ball state
    cx, cy = width // 2, height // 2
    dx, dy = 8, 6
    radius = 30
    
    for i in range(num_frames):
        # Create a blank black frame
        frame = np.zeros((height, width, 3), dtype=np.uint8)
        
        # Draw background coordinate grid lines for visualization
        for x in range(0, width, 40):
            cv2.line(frame, (x, 0), (x, height), (30, 30, 30), 1)
        for y in range(0, height, 40):
            cv2.line(frame, (0, y), (width, y), (30, 30, 30), 1)

        # Update ball position
        cx += dx
        cy += dy
        
        # Boundary bounce check
        if cx - radius <= 0 or cx + radius >= width:
            dx = -dx
            cx += dx
        if cy - radius <= 0 or cy + radius >= height:
            dy = -dy
            cy += dy
            
        # Draw bouncing ball (Cyan circle)
        cv2.circle(frame, (cx, cy), radius, (255, 255, 0), -1)
        # Draw bouncing ball border (Dark Blue)
        cv2.circle(frame, (cx, cy), radius, (255, 0, 0), 2)
        
        # Overlay visual confirmation text
        cv2.putText(
            frame,
            f"SleepGuardian AI Test Video Frame: {i + 1}",
            (30, 50),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (255, 255, 255),
            2
        )
        
        out.write(frame)
        
    out.release()
    logger.info("Mock video generation completed successfully.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="SleepGuardian AI Video processing runner with YOLOv11.")
    parser.add_argument(
        "--video",
        type=str,
        default=None,
        help="Path to target MP4 video file. Defaults to videos/test1.mp4, falling back to videos/test.mp4."
    )
    parser.add_argument(
        "--no-display",
        action="store_true",
        help="Suppress graphical display playback (useful for headless setups)."
    )
    args = parser.parse_args()

    video_dir = Path(__file__).resolve().parent / "videos"
    
    # Resolve input video path: prioritize custom arg -> test1.mp4 -> test.mp4
    if args.video:
        input_video = Path(args.video)
    else:
        test1_path = video_dir / "test1.mp4"
        test_path = video_dir / "test.mp4"
        if test1_path.exists():
            input_video = test1_path
            logger.info(f"Target test video 'test1.mp4' detected. Using: {input_video}")
        else:
            input_video = test_path
            logger.info(f"Defaulting to synthetic test video: {input_video}")
            
    # Auto-generate bouncing ball video if falling back and file doesn't exist
    if input_video.name == "test.mp4" and not input_video.exists():
        generate_mock_video(input_video)

    output_video = video_dir / f"output_{input_video.stem}.mp4"

    # Initialize YOLODetector
    detector = YOLODetector(
        model_path=settings.YOLO_MODEL_PATH,
        conf_threshold=settings.YOLO_CONF_THRESHOLD
    )

    # Instantiate the VideoProcessor with the YOLODetector passed in
    processor = VideoProcessor(
        video_path=str(input_video),
        output_path=str(output_video),
        display=not args.no_display,
        detector=detector
    )
    
    logger.info(f"Starting VideoProcessor on: {input_video} ...")
    try:
        processor.process()
        logger.info(f"Video processing finished successfully. Output saved to: {output_video}")
    except Exception as e:
        logger.error(f"Video processing execution failed: {e}")

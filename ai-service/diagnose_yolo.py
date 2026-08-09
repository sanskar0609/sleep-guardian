import argparse
from pathlib import Path
import cv2
from ultralytics import YOLO

def main():
    parser = argparse.ArgumentParser(description="Diagnostic script to print non-person YOLO detections in a video file.")
    parser.add_argument(
        "--video",
        type=str,
        default="videos/test1.mp4",
        help="Path to the input video file (default: videos/test1.mp4)"
    )
    parser.add_argument(
        "--conf",
        type=float,
        default=0.05,
        help="Confidence threshold (default: 0.05)"
    )
    args = parser.parse_args()

    video_path = Path(args.video)
    if not video_path.exists():
        print(f"Error: Video file not found at {video_path.resolve()}")
        return

    print(f"Loading YOLOv11 model 'yolo11n.pt'...")
    model = YOLO("yolo11n.pt")

    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        print(f"Error: Failed to open video file {video_path}")
        return

    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    print(f"Opened video: {video_path.name}")
    print(f"Total Frames: {total_frames} | Conf Threshold: {args.conf}")
    print("Scanning video (every 10th frame) for non-person detections...")
    print("=" * 60)

    frame_count = 0
    non_person_detections = 0
    unique_classes_detected = set()

    while True:
        ret = cap.grab()
        if not ret:
            break
        frame_count += 1

        if frame_count % 10 != 0:
            continue

        ret, frame = cap.retrieve()
        if not ret:
            break

        results = model.track(
            source=frame,
            conf=args.conf,
            persist=True,
            tracker="bytetrack.yaml",
            verbose=False
        )

        if len(results) > 0:
            result = results[0]
            boxes = result.boxes
            for i in range(len(boxes)):
                cls_id = int(boxes.cls[i].item())
                conf = float(boxes.conf[i].item())
                class_name = model.names.get(cls_id, "unknown")
                unique_classes_detected.add(class_name)

                if cls_id != 0:  # If not a person
                    non_person_detections += 1
                    xyxy = boxes.xyxy[i].cpu().numpy()
                    bbox_str = f"[{int(xyxy[0])}, {int(xyxy[1])}, {int(xyxy[2])}, {int(xyxy[3])}]"
                    print(f"Frame {frame_count}: {class_name:<12} ID={cls_id:<2} confidence={conf:.2f} bbox={bbox_str}")

    cap.release()
    print("\n" + "=" * 60)
    print("Scan completed.")
    print(f"Total frames scanned: {frame_count}")
    print(f"Total non-person detections: {non_person_detections}")
    print(f"All unique classes detected in video: {sorted(list(unique_classes_detected))}")

if __name__ == "__main__":
    main()

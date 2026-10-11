import os
import sys
import time
import argparse
import cv2
from ultralytics import YOLO
from temporal_tracker import TemporalTracker

def run_tracking_pipeline(source, model_path, output_dir):
    os.makedirs(output_dir, exist_ok=True)
    
    print(f"Loading model: {model_path}")
    model = YOLO(model_path, task="detect")
    names = model.names
    
    tracker = TemporalTracker(
        confidence_threshold=0.25,
        confirmation_frames=3,
        max_missing_frames=2,
        alert_cooldown_seconds=10.0
    )
    
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        print(f"Error: Cannot open video source {source}")
        return
        
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    
    source_name = os.path.basename(str(source))
    out_path = os.path.join(output_dir, f"tracked_{source_name}")
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(out_path, fourcc, fps, (width, height))
    
    print("Starting ByteTrack + Temporal Confirmation Pipeline...")
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
            
        current_time = time.time()
        
        # Run YOLO with ByteTrack integrated engine
        # tracker="bytetrack.yaml" handles the tracking internally
        results = model.track(frame, tracker="bytetrack.yaml", persist=True, conf=0.25, iou=0.45, verbose=False)
        annotated_frame = results[0].plot()
        
        detected_objects = []
        if results[0].boxes and results[0].boxes.id is not None:
            boxes = results[0].boxes
            track_ids = boxes.id.int().cpu().tolist()
            confidences = boxes.conf.cpu().tolist()
            class_ids = boxes.cls.int().cpu().tolist()
            
            for tid, conf, cid in zip(track_ids, confidences, class_ids):
                cls_name = names.get(cid, str(cid))
                detected_objects.append({
                    "track_id": tid,
                    "class": cls_name,
                    "conf": conf
                })
                
        # Send to temporal confirmation logic
        alerts = tracker.update(detected_objects, current_time=current_time)
        
        # Display alerts on frame
        if alerts:
            for idx, alert in enumerate(alerts):
                cv2.putText(annotated_frame, f"ALERT: {alert}", (50, 50 + (idx * 40)), 
                            cv2.FONT_HERSHEY_SIMPLEX, 1.2, (0, 0, 255), 3)
                print(f"[{time.strftime('%X')}] {alert}")
                
        out.write(annotated_frame)
        
    cap.release()
    out.release()
    print(f"\nTracking complete. Output saved to {out_path}")

if __name__ == "__main__":
    current_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    default_model = os.path.join(current_dir, "models", "best.pt")
    if not os.path.exists(default_model):
        default_model = os.path.join(current_dir, "runs", "baseline", "weights", "best.pt")
    default_output = os.path.join(current_dir, "results")

    parser = argparse.ArgumentParser(description="Run YOLO ByteTrack + Temporal Logic")
    parser.add_argument("--source", type=str, required=True, help="Video file or RTSP stream URL")
    parser.add_argument("--model", type=str, 
                        default=default_model)
    parser.add_argument("--output", type=str,
                        default=default_output)
    args = parser.parse_args()
    
    run_tracking_pipeline(args.source, args.model, args.output)

import os
import sys
import time
import argparse
from collections import defaultdict
import cv2
from ultralytics import YOLO

def run_video_inference(source, model_path, output_dir):
    os.makedirs(output_dir, exist_ok=True)
    
    # Load model
    print(f"Loading model: {model_path}")
    model = YOLO(model_path, task="detect")
    names = model.names
    
    # Open video
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        print(f"Error: Cannot open video source {source}")
        sys.exit(1)
        
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    # Not all sources report FPS correctly (like some RTSP streams)
    fps_prop = cap.get(cv2.CAP_PROP_FPS)
    fps = fps_prop if fps_prop > 0 else 30.0

    # Output video writer
    source_name = os.path.basename(str(source))
    if not source_name or source_name == "0":
        source_name = "stream_output.mp4"
    else:
        source_name = f"annotated_{source_name}"
        
    out_path = os.path.join(output_dir, source_name)
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(out_path, fourcc, fps, (width, height))
    
    class_tallies = defaultdict(int)
    
    print("Starting video inference...")
    start_time = time.time()
    total_frames = 0
    inference_total_time = 0.0

    while True:
        ret, frame = cap.read()
        if not ret:
            break
            
        total_frames += 1
        
        t0 = time.time()
        # Ultralytics inference
        results = model.predict(frame, conf=0.25, iou=0.45, verbose=False)
        t1 = time.time()
        inference_total_time += (t1 - t0)
        
        annotated_frame = results[0].plot()
        out.write(annotated_frame)
        
        # Tally detections
        # results[0].boxes contains the detection info
        for box in results[0].boxes:
            cls_id = int(box.cls[0].item())
            class_name = names.get(cls_id, str(cls_id))
            class_tallies[class_name] += 1
            
    # Cleanup
    cap.release()
    out.release()
    cv2.destroyAllWindows()
    
    end_time = time.time()
    processing_time = end_time - start_time
    
    overall_fps = total_frames / processing_time if processing_time > 0 else 0
    inference_fps = total_frames / inference_total_time if inference_total_time > 0 else 0

    print("\n--- Inference Report ---")
    print(f"Processing Time (Total): {processing_time:.2f} seconds")
    print(f"Total Frames Processed: {total_frames}")
    print(f"Overall FPS (including I/O): {overall_fps:.2f}")
    print(f"Inference FPS (model only): {inference_fps:.2f}")
    print("\nTotal Detections per Class (across all frames):")
    for cls_name, count in class_tallies.items():
        print(f" - {cls_name}: {count}")
    print(f"\nAnnotated video saved successfully to: {out_path}")

if __name__ == "__main__":
    current_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    default_model = os.path.join(current_dir, "models", "best.pt")
    if not os.path.exists(default_model):
        default_model = os.path.join(current_dir, "runs", "baseline", "weights", "best.pt")
    default_output = os.path.join(current_dir, "results")

    parser = argparse.ArgumentParser(description="Run YOLO video inference")
    parser.add_argument("--source", type=str, required=True, help="Video file or RTSP stream URL")
    parser.add_argument("--model", type=str, 
                        default=default_model,
                        help="Path to YOLO best.pt")
    parser.add_argument("--output", type=str,
                        default=default_output,
                        help="Output directory")
                        
    args = parser.parse_args()
    
    if not os.path.exists(args.model):
        print(f"Warning: {args.model} not found.")
        print("Because this is a simulated sandbox scenario without the 50 hour training run, you can run this script to test the camera/video pipeline using a default model if you override it, or it will fail here.")
        
    run_video_inference(args.source, args.model, args.output)

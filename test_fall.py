import cv2
import numpy as np
from ultralytics import YOLO

model = YOLO("ai-service/sg_fall.pt")
black_frame = np.zeros((480, 640, 3), dtype=np.uint8)

results = model(black_frame, verbose=False)
with open("fall_results.txt", "w") as f:
    f.write(f"Results length: {len(results)}\n")
    if results:
        res = results[0]
        f.write(f"Boxes: {res.boxes}\n")
        if hasattr(res, "keypoints") and res.keypoints is not None:
             f.write(f"Keypoints type: {type(res.keypoints)}\n")
             f.write(f"Keypoints conf: {res.keypoints.conf}\n")
             f.write(f"Keypoints xyn: {res.keypoints.xyn}\n")

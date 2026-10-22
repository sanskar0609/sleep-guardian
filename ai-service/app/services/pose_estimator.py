import os
import cv2
import numpy as np
import logging
from typing import Dict, Optional, Tuple

logger = logging.getLogger("app.pose_estimator")

class PoseEstimator:
    """
    A service class wrapping MediaPipe Pose or YOLO-Pose to estimate body landmarks
    on cropped person images. Supports seamless fallback across platforms.
    """
    def __init__(self):
        self.backend = None
        self.mp_pose = None
        self.pose = None
        self.yolo_pose = None

        # 1. Try MediaPipe Pose if available on current Python runtime
        try:
            import mediapipe as mp
            if hasattr(mp, "solutions") and hasattr(mp.solutions, "pose"):
                self.mp_pose = mp.solutions.pose
                self.pose = self.mp_pose.Pose(
                    static_image_mode=False,
                    model_complexity=1,
                    enable_segmentation=False,
                    min_detection_confidence=0.5,
                    min_tracking_confidence=0.5
                )
                self.backend = "mediapipe"
                logger.info("PoseEstimator initialized with MediaPipe backend.")
        except Exception as e:
            logger.debug(f"MediaPipe Pose unavailable: {e}")

        # 2. Seamless fallback to YOLO-Pose (yolov8s-pose.pt)
        if self.backend is None:
            try:
                from ultralytics import YOLO
                from app.core.config import BASE_DIR
                
                candidates = [
                    os.path.join(BASE_DIR, "yolov8s-pose.pt"),
                    "yolov8s-pose.pt",
                    os.path.join(BASE_DIR, "..", "yolov8s-pose.pt"),
                    "yolo11n-pose.pt"
                ]
                model_path = None
                for c in candidates:
                    if os.path.exists(c):
                        model_path = c
                        break
                
                if model_path:
                    self.yolo_pose = YOLO(model_path)
                    self.backend = "yolo"
                    logger.info(f"PoseEstimator initialized with YOLO-Pose backend ({model_path}).")
                else:
                    logger.warning("No pose weights found. Pose estimation will use aspect ratio fallback.")
            except Exception as e:
                logger.warning(f"Failed to initialize YOLO-Pose backend: {e}")

    def estimate(self, crop_bgr: np.ndarray) -> Optional[Dict[str, Tuple[float, float, float]]]:
        """
        Runs Pose estimation on a cropped person BGR image.
        Returns a dictionary of relevant landmarks (left_shoulder, right_shoulder,
        left_hip, right_hip, left_ankle, right_ankle, nose) represented as (x, y, visibility)
        relative to the crop boundaries (normalized [0.0, 1.0]).
        """
        if crop_bgr is None or crop_bgr.size == 0:
            return None

        # A) MediaPipe estimation
        if self.backend == "mediapipe" and self.pose is not None:
            try:
                crop_rgb = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2RGB)
                results = self.pose.process(crop_rgb)
                if not results.pose_landmarks:
                    return None
                landmarks = results.pose_landmarks.landmark
                return {
                    "left_shoulder": (landmarks[11].x, landmarks[11].y, landmarks[11].visibility),
                    "right_shoulder": (landmarks[12].x, landmarks[12].y, landmarks[12].visibility),
                    "left_hip": (landmarks[23].x, landmarks[23].y, landmarks[23].visibility),
                    "right_hip": (landmarks[24].x, landmarks[24].y, landmarks[24].visibility),
                    "left_ankle": (landmarks[27].x, landmarks[27].y, landmarks[27].visibility),
                    "right_ankle": (landmarks[28].x, landmarks[28].y, landmarks[28].visibility),
                    "nose": (landmarks[0].x, landmarks[0].y, landmarks[0].visibility),
                }
            except Exception as e:
                logger.debug(f"MediaPipe pose process error: {e}")
                return None

        # B) YOLO-Pose estimation
        if self.backend == "yolo" and self.yolo_pose is not None:
            try:
                results = self.yolo_pose(crop_bgr, verbose=False)
                if (
                    len(results) > 0
                    and results[0].keypoints is not None
                    and results[0].keypoints.xyn is not None
                    and len(results[0].keypoints.xyn) > 0
                ):
                    kpts = results[0].keypoints.xyn[0].cpu().numpy()
                    conf = (
                        results[0].keypoints.conf[0].cpu().numpy()
                        if results[0].keypoints.conf is not None
                        else [1.0] * 17
                    )
                    if len(kpts) >= 17:
                        return {
                            "left_shoulder": (float(kpts[5][0]), float(kpts[5][1]), float(conf[5])),
                            "right_shoulder": (float(kpts[6][0]), float(kpts[6][1]), float(conf[6])),
                            "left_hip": (float(kpts[11][0]), float(kpts[11][1]), float(conf[11])),
                            "right_hip": (float(kpts[12][0]), float(kpts[12][1]), float(conf[12])),
                            "left_ankle": (float(kpts[15][0]), float(kpts[15][1]), float(conf[15])),
                            "right_ankle": (float(kpts[16][0]), float(kpts[16][1]), float(conf[16])),
                            "nose": (float(kpts[0][0]), float(kpts[0][1]), float(conf[0])),
                        }
            except Exception as e:
                logger.debug(f"YOLO-Pose process error: {e}")
                return None

        return None

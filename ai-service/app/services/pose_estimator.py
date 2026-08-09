import cv2
import mediapipe as mp
import numpy as np
from typing import Dict, Optional, Tuple

class PoseEstimator:
    """
    A service class wrapping MediaPipe Pose to estimate body landmarks
    on cropped person images.
    """
    def __init__(self):
        self.mp_pose = mp.solutions.pose
        self.pose = self.mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            enable_segmentation=False,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )

    def estimate(self, crop_bgr: np.ndarray) -> Optional[Dict[str, Tuple[float, float, float]]]:
        """
        Runs Pose estimation on a cropped person BGR image.
        Returns a dictionary of relevant landmarks (left_shoulder, right_shoulder,
        left_hip, right_hip, left_ankle, right_ankle, nose) represented as (x, y, visibility)
        relative to the crop boundaries.
        """
        if crop_bgr is None or crop_bgr.size == 0:
            return None

        # Convert crop to RGB for MediaPipe
        crop_rgb = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2RGB)
        results = self.pose.process(crop_rgb)

        if not results.pose_landmarks:
            return None

        landmarks = results.pose_landmarks.landmark
        
        landmark_map = {
            "left_shoulder": (landmarks[11].x, landmarks[11].y, landmarks[11].visibility),
            "right_shoulder": (landmarks[12].x, landmarks[12].y, landmarks[12].visibility),
            "left_hip": (landmarks[23].x, landmarks[23].y, landmarks[23].visibility),
            "right_hip": (landmarks[24].x, landmarks[24].y, landmarks[24].visibility),
            "left_ankle": (landmarks[27].x, landmarks[27].y, landmarks[27].visibility),
            "right_ankle": (landmarks[28].x, landmarks[28].y, landmarks[28].visibility),
            "nose": (landmarks[0].x, landmarks[0].y, landmarks[0].visibility),
        }
        return landmark_map

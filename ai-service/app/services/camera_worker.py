import threading
import time
import cv2
import logging
from datetime import datetime
from typing import Optional
from app.services.detector import YOLODetector
from app.services.face_recognizer import FaceRecognizer
from app.services.pose_estimator import PoseEstimator
from app.services.sleep_detector import SleepRuleEngine, SleepState
from app.schemas.events import Event
from app.services.event_manager import event_manager
from app.core.config import settings

logger = logging.getLogger("app.camera_worker")

class CameraWorker:
    """
    Independent background thread runner for a single CCTV camera source.
    Opens the stream, decodes frames, runs the AI pipeline, and manages state/events.
    """
    def __init__(self, camera_id: str, source: str, detector: YOLODetector, face_recognizer: Optional[FaceRecognizer] = None):
        self.camera_id = camera_id
        self.source = source
        self.detector = detector
        self.face_recognizer = face_recognizer
        
        # Unique instance components for state isolation
        self.pose_estimator = PoseEstimator()
        self.sleep_detector = SleepRuleEngine(
            overlap_threshold=settings.SLEEP_OVERLAP_THRESHOLD,
            posture_angle_threshold=settings.SLEEP_POSTURE_ANGLE_THRESHOLD,
            movement_threshold=settings.SLEEP_MOVEMENT_THRESHOLD,
            sleep_duration_seconds=settings.SLEEP_DURATION_MINUTES * 60.0,
            debounce_seconds=settings.SLEEP_DEBOUNCE_SECONDS
        )
        
        # Thread controls
        self._stop_event = threading.Event()
        self._thread: Optional[threading.Thread] = None
        
        # Real-time state metrics
        self.status = "starting"  # starting, running, stopping, stopped, error, offline, reconnecting
        self.fps = 0.0
        self.frames_processed = 0
        self.last_frame_time = "N/A"
        self.last_error: Optional[str] = None
        
        # Worker pipeline persistence logs
        self.track_identities = {}
        self.track_last_recognition_frame = {}
        self.emitted_unknown_tracks = set()
        self.last_movement_emitted = {}  # track_id -> timestamp (float)
        self.track_midpoint_history = {} # track_id -> list of (timestamp, x, y)
        self.offline_event_emitted = False

    def start(self) -> None:
        """
        Launches the background processing thread.
        """
        self._stop_event.clear()
        self.status = "starting"
        self._thread = threading.Thread(target=self._run_loop, name=f"CameraWorker-{self.camera_id}", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        """
        Signals the thread to stop processing and joins.
        """
        self.status = "stopping"
        self._stop_event.set()
        if self._thread:
            self._thread.join(timeout=5.0)
        self.status = "stopped"
        logger.info(f"CameraWorker {self.camera_id} stopped successfully.")

    def _run_loop(self) -> None:
        cap = None
        reconnect_attempts = 0
        max_reconnects = 5
        reconnect_delay = 2.0
        
        try:
            while not self._stop_event.is_set():
                # Open connection if not open
                if cap is None or not cap.isOpened():
                    logger.info(f"Camera {self.camera_id} connecting to source: {self.source}")
                    
                    # Convert to integer index if webcam index is string digits
                    src = self.source
                    if isinstance(src, str) and src.isdigit():
                        src = int(src)
                        
                    cap = cv2.VideoCapture(src)
                    
                    if not cap.isOpened():
                        logger.warning(f"Camera {self.camera_id} failed to connect to source: {self.source}")
                        self.status = "offline"
                        self.last_error = "failed to open video source"
                        
                        if not self.offline_event_emitted:
                            self._emit_offline_event("failed to open source")
                            self.offline_event_emitted = True
                            
                        reconnect_attempts += 1
                        if reconnect_attempts > max_reconnects:
                            self.status = "error"
                            self.last_error = "max reconnection attempts exceeded"
                            logger.error(f"Camera {self.camera_id} initialization failed permanently.")
                            break
                        
                        # Wait before retry
                        for _ in range(int(reconnect_delay * 10)):
                            if self._stop_event.is_set():
                                break
                            time.sleep(0.1)
                        self.status = "reconnecting"
                        continue
                    else:
                        logger.info(f"Camera {self.camera_id} connected successfully.")
                        self.status = "running"
                        self.last_error = None
                        reconnect_attempts = 0
                        self.offline_event_emitted = False
                
                # Read Frame
                start_time = time.time()
                ret, frame = cap.read()
                
                if not ret:
                    logger.warning(f"Camera {self.camera_id} lost connection during capture loop.")
                    cap.release()
                    cap = None
                    self.status = "offline"
                    self.last_error = "stream disconnected"
                    
                    if not self.offline_event_emitted:
                        self._emit_offline_event("stream disconnected")
                        self.offline_event_emitted = True
                        
                    reconnect_attempts += 1
                    if reconnect_attempts > max_reconnects:
                        self.status = "error"
                        self.last_error = "max reconnection attempts exceeded"
                        logger.error(f"Camera {self.camera_id} reconnection failed permanently.")
                        break
                        
                    self.status = "reconnecting"
                    for _ in range(int(reconnect_delay * 10)):
                        if self._stop_event.is_set():
                            break
                        time.sleep(0.1)
                    continue
                
                # Frame successfully read
                self.frames_processed += 1
                self.last_frame_time = datetime.utcnow().isoformat() + "Z"
                
                # Execute core AI frame processing
                try:
                    self._process_frame(frame)
                except Exception as ex:
                    logger.exception(f"Error processing frame in CameraWorker {self.camera_id}: {ex}")
                
                # Calculate processing execution time and regulate FPS
                elapsed = time.time() - start_time
                curr_fps = 1.0 / elapsed if elapsed > 0 else 0.0
                self.fps = 0.9 * self.fps + 0.1 * curr_fps if self.fps > 0.0 else curr_fps
                
                # Regulate processing rate to prevent 100% CPU spinning (limit file source processing)
                fps_prop = cap.get(cv2.CAP_PROP_FPS)
                target_fps = fps_prop if (0.0 < fps_prop <= 60.0) else 30.0
                frame_delay = 1.0 / target_fps
                sleep_time = frame_delay - (time.time() - start_time)
                if sleep_time > 0:
                    time.sleep(sleep_time)
                    
        except Exception as e:
            logger.exception(f"Unhandled error in CameraWorker {self.camera_id} run loop: {e}")
            self.status = "error"
            self.last_error = str(e)
        finally:
            if cap is not None:
                cap.release()
            self.status = "stopped"
            logger.info(f"CameraWorker {self.camera_id} resource release completed.")

    def _process_frame(self, frame) -> None:
        # Run YOLO detection + tracking
        detections_result = self.detector.detect(frame, self.frames_processed)
        
        for det in detections_result.detections:
            if det.class_name == "person" and det.track_id is not None:
                track_id = det.track_id
                
                # 1. Resolve overlap with bed
                try:
                    person_idx = detections_result.detections.index(det)
                except ValueError:
                    person_idx = -1
                    
                overlap_ratio = 0.0
                if person_idx != -1:
                    for overlap in detections_result.overlaps:
                        if overlap.person_idx == person_idx:
                            overlap_ratio = max(overlap_ratio, overlap.overlap_ratio)

                # 2. Bounding box & crop
                box = det.box
                x1, y1, x2, y2 = map(int, [box.xmin, box.ymin, box.xmax, box.ymax])
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(frame.shape[1], x2), min(frame.shape[0], y2)
                crop_width = x2 - x1
                crop_height = y2 - y1
                person_crop = frame[y1:y2, x1:x2]

                # 3. MediaPipe Pose landmarks
                pose_landmarks = None
                if person_crop.size > 0:
                    pose_landmarks = self.pose_estimator.estimate(person_crop)

                # 4. Face Recognition (Periodic)
                person_name = self.track_identities.get(track_id, "Unknown")
                if self.face_recognizer:
                    is_new_track = track_id not in self.track_identities
                    interval_elapsed = (
                        self.frames_processed - self.track_last_recognition_frame.get(track_id, 0)
                        >= settings.FACE_RECOGNITION_INTERVAL
                    )
                    if is_new_track or interval_elapsed:
                        if person_crop.size > 0:
                            faces = self.face_recognizer.detect_faces(person_crop)
                            if faces:
                                largest_face = max(faces, key=lambda f: (f["bbox"][2] - f["bbox"][0]) * (f["bbox"][3] - f["bbox"][1]))
                                name, score = self.face_recognizer.recognize_face(largest_face["embedding"])
                                self.track_identities[track_id] = name
                                self.track_last_recognition_frame[track_id] = self.frames_processed
                                person_name = name
                                
                                if name == "Unknown":
                                    if track_id not in self.emitted_unknown_tracks:
                                        self._emit_unknown_event(track_id, score)
                                        self.emitted_unknown_tracks.add(track_id)
                            else:
                                if is_new_track:
                                    self.track_identities[track_id] = "Unknown"
                                    person_name = "Unknown"

                # 5. Sleep Rule Engine Update
                state, event = self.sleep_detector.update(
                    track_id=track_id,
                    person_id=person_name,
                    overlap_ratio=overlap_ratio,
                    pose_landmarks=pose_landmarks,
                    crop_width=crop_width,
                    crop_height=crop_height,
                    current_time=time.time()
                )

                if event:
                    self._emit_sleep_wake_event(event)

                # 6. Movement detection
                self._calculate_and_emit_movement(track_id, person_name, x1, y1, x2, y2)

    def _emit_offline_event(self, reason: str) -> None:
        event = Event(
            event="camera-offline",
            camera_id=self.camera_id,
            timestamp=datetime.utcnow().isoformat() + "Z",
            person_id=None,
            track_id=None,
            data={"reason": reason}
        )
        event_manager.publish_event(event)

    def _emit_unknown_event(self, track_id: int, similarity: float) -> None:
        event = Event(
            event="unknown-person",
            camera_id=self.camera_id,
            timestamp=datetime.utcnow().isoformat() + "Z",
            person_id=None,
            track_id=str(track_id),
            data={"similarity": float(round(similarity, 2))}
        )
        event_manager.publish_event(event)

    def _emit_sleep_wake_event(self, raw_event: dict) -> None:
        event_type = raw_event["event"]
        person_id = raw_event["person_id"]
        track_id = raw_event["track_id"]
        timestamp = raw_event["timestamp"]
        
        data = {}
        if event_type == "wake-up":
            data["sleep_duration"] = raw_event.get("sleep_duration", 0.0)
            
        event = Event(
            event=event_type,
            camera_id=self.camera_id,
            person_id=person_id if person_id != "Unknown" else None,
            track_id=track_id,
            timestamp=timestamp,
            data=data
        )
        event_manager.publish_event(event)

    def _calculate_and_emit_movement(self, track_id: int, person_name: str, x1: int, y1: int, x2: int, y2: int) -> None:
        midpoint = ((x1 + x2) / 2.0, (y1 + y2) / 2.0)
        current_time = time.time()
        
        if track_id not in self.track_midpoint_history:
            self.track_midpoint_history[track_id] = []
            
        self.track_midpoint_history[track_id].append((current_time, midpoint[0], midpoint[1]))
        
        # Filter history to last 1.0 second
        valid_history = [pt for pt in self.track_midpoint_history[track_id] if current_time - pt[0] <= 1.0]
        self.track_midpoint_history[track_id] = valid_history
        
        if len(valid_history) >= 2:
            # Measure accumulated Euclidean distance over 1 second
            total_dist = 0.0
            for i in range(1, len(valid_history)):
                dx = valid_history[i][1] - valid_history[i-1][1]
                dy = valid_history[i][2] - valid_history[i-1][2]
                total_dist += (dx*dx + dy*dy)**0.5
                
            dt = valid_history[-1][0] - valid_history[0][0]
            speed = total_dist / dt if dt > 0.0 else 0.0
            # Trigger high movement event if landmark-based movement score exceeds threshold
            movement_score = self.sleep_detector.last_movement_scores.get(track_id, 0.0)
            if movement_score > settings.SLEEP_MOVEMENT_THRESHOLD:
                last_emitted = self.last_movement_emitted.get(track_id, 0.0)
                if current_time - last_emitted >= settings.SLEEP_MOVEMENT_COOLDOWN:
                    self.last_movement_emitted[track_id] = current_time
                    event = Event(
                        event="movement",
                        camera_id=self.camera_id,
                        person_id=person_name if person_name != "Unknown" else None,
                        track_id=str(track_id),
                        timestamp=datetime.utcnow().isoformat() + "Z",
                        data={
                            "movementScore": float(round(movement_score, 4)),
                            "movementType": "body-movement"
                        }
                    )
                    event_manager.publish_event(event)

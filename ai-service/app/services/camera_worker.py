import threading
import time
import cv2
import logging
from datetime import datetime
from typing import Optional
from pathlib import Path
import numpy as np
import torch
import torch.nn as nn
import librosa
from ultralytics import YOLO
from app.services.detector import YOLODetector
from app.services.face_recognizer import FaceRecognizer
from app.services.pose_estimator import PoseEstimator
from app.services.sleep_detector import SleepRuleEngine, SleepState
from app.schemas.events import Event
from app.services.event_manager import event_manager
from app.services.name_resolver import NameResolver
from app.core.config import settings, BASE_DIR

logger = logging.getLogger("app.camera_worker")

class ShoutClassifier(nn.Module):
    def __init__(self):
        super().__init__()
        self.conv1 = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.MaxPool2d(2)
        )
        self.conv2 = nn.Sequential(
            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(),
            nn.MaxPool2d(2)
        )
        self.conv3 = nn.Sequential(
            nn.Conv2d(64, 128, kernel_size=3, padding=1),
            nn.BatchNorm2d(128),
            nn.ReLU(),
            nn.MaxPool2d(2)
        )
        self.pool = nn.AdaptiveAvgPool2d((4, 4))
        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(2048, 256),
            nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(256, 64),
            nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(64, 2)
        )
        
    def forward(self, x):
        x = self.conv1(x)
        x = self.conv2(x)
        x = self.conv3(x)
        x = self.pool(x)
        x = self.classifier(x)
        return x

def load_audio_with_av(video_path: str, target_sr: int = 22050):
    try:
        import av
        container = av.open(video_path)
        audio_stream = next((s for s in container.streams if s.type == "audio"), None)
        if not audio_stream:
            return None
            
        resampler = av.AudioResampler(
            format="fltp",
            layout="mono",
            rate=target_sr,
        )
        
        samples = []
        for frame in container.decode(audio_stream):
            resampled_frames = resampler.resample(frame)
            for rf in resampled_frames:
                arr = rf.to_ndarray()
                samples.append(arr[0])
                
        if not samples:
            return None
            
        audio_data = np.concatenate(samples)
        return audio_data
    except Exception as ex:
        logger.debug(f"PyAV extractor failed or not supported for {video_path}: {ex}")
        return None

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

        # Load extra threat detection models: Fall, Fight, Shout
        try:
            self.fall_model = YOLO(str(BASE_DIR / "sg_fall.pt"))
            logger.info("Fall detection model sg_fall.pt loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load fall model sg_fall.pt: {e}")
            self.fall_model = None

        try:
            self.fight_model = YOLO(str(BASE_DIR / "sg_fight.pt"))
            logger.info("Fight detection model sg_fight.pt loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load fight model sg_fight.pt: {e}")
            self.fight_model = None

        self.shout_model = ShoutClassifier()
        try:
            state_data = torch.load(str(BASE_DIR / "sg_shout.pt"), map_location="cpu")
            self.shout_model.load_state_dict(state_data["model_state_dict"])
            self.shout_model.eval()
            logger.info("Shout detection model sg_shout.pt loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load shout model sg_shout.pt: {e}")
            self.shout_model = None

        # Preloaded audio data for shout detection
        self.audio_data = None
        
        # Real-time state metrics
        self.status = "starting"  # starting, running, stopping, stopped, error, offline, reconnecting
        self.fps = 0.0
        self.frames_processed = 0
        self.last_frame_time = "N/A"
        self.last_error: Optional[str] = None
        self.current_frame = None  # Cache for MJPEG proxy streaming
        
        # Worker pipeline persistence logs
        self.track_identities = {}
        self.track_names = {}
        self.track_sleep_states = {}
        self.track_last_recognition_frame = {}
        self.last_confirmed_resident_id: Optional[str] = None
        self.last_confirmed_resident_name: Optional[str] = None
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
                        
                        # Preload audio and adjust sleep threshold if the source is a file
                        if isinstance(self.source, str) and Path(self.source).exists():
                            self.sleep_detector.sleep_duration_seconds = 15.0
                            self.sleep_detector.debounce_seconds = 2.0
                            logger.info("Video file detected: adjusted sleep confirmation to 15s for responsive detection.")
                            try:
                                logger.info(f"Preloading audio from local video file using PyAV: {self.source}")
                                self.audio_data = load_audio_with_av(self.source, target_sr=22050)
                                if self.audio_data is not None:
                                    logger.info(f"Preloaded {len(self.audio_data)} audio samples.")
                                else:
                                    logger.info("No audio stream found or PyAV extraction failed. Fallback simulation enabled.")
                            except Exception as ex:
                                logger.error(f"Failed to preload audio: {ex}")
                                self.audio_data = None
                
                # Read Frame
                start_time = time.time()
                ret, frame = cap.read()
                
                if not ret:
                    # If video file source, loop playback seamlessly from beginning
                    src_str = str(self.source)
                    is_file = isinstance(self.source, str) and (
                        Path(self.source).exists()
                        or not src_str.startswith("http://")
                        and not src_str.startswith("https://")
                        and not src_str.startswith("rtsp://")
                        and not src_str.isdigit()
                    )
                    if is_file:
                        cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                        ret, frame = cap.read()
                        if not ret:
                            logger.info(f"Video loop reached end for {self.camera_id}. Reopening source: {self.source}")
                            cap.release()
                            cap = cv2.VideoCapture(src)
                            ret, frame = cap.read()
                        if ret:
                            reconnect_attempts = 0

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
                    # Cache the processed frame (annotated tracking could be added here in future, 
                    # but pure unmodified frame is safest for proxy latency)
                    import copy
                    self.current_frame = frame.copy()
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

    def _post_safety_alert(self, event_type: str, object_type: str, confidence: float) -> None:
        """
        Dispatches safety alerts (Weapons, Falls, Fights, Shouts, Intruders) asynchronously
        to the central safety events service.
        """
        import threading, urllib.request, json
        def post():
            try:
                cid_str = "".join(filter(str.isdigit, str(self.camera_id)))
                cid = int(cid_str) if cid_str else 1
                payload = {
                    "cameraId": cid,
                    "eventType": event_type,
                    "objectType": object_type,
                    "confidence": float(round(confidence, 4))
                }
                req = urllib.request.Request(
                    "http://127.0.0.1:8087/api/v1/safety/events",
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST"
                )
                with urllib.request.urlopen(req, timeout=3.0): pass
            except Exception as e:
                logger.debug(f"Failed posting safety alert '{event_type}': {e}")
        threading.Thread(target=post, daemon=True).start()

    def _process_frame(self, frame) -> None:
        # 1. Run Weapon System inference natively inside the CCTV processing thread
        try:
            from app.weapon.router import weapon_system
            if weapon_system is not None:
                weapon_response = weapon_system.process_frame(frame)
                if weapon_response.event and weapon_response.event.type:
                    evt_type = weapon_response.event.type
                    
                    if evt_type in ["PISTOL_DETECTED", "KNIFE_DETECTED"]:
                        obj_type = evt_type.split('_')[0].lower()
                        max_conf = 0.9
                        for obj in weapon_response.objects:
                            if obj.class_name == obj_type:
                                max_conf = obj.confidence
                                break
                        # Safely emit payload non-blocking to Safety Events service
                        self._post_safety_alert(evt_type, obj_type, max_conf)
                        # Also publish to event_manager for real-time live telemetry
                        event_manager.publish_event(Event(
                            event=evt_type,
                            camera_id=self.camera_id,
                            person_id=None,
                            track_id=None,
                            timestamp=datetime.utcnow().isoformat() + "Z",
                            data={"confidence": float(round(max_conf, 2)), "objectType": obj_type}
                        ))
        except Exception as e:
            logger.error(f"Weapon integration error: {e}")

        # 2. Run YOLO Sleep sequence + tracking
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

                # 4. Face Recognition with Track Identity Persistence
                person_id = self.track_identities.get(track_id, "Unknown")
                person_name = self.track_names.get(track_id, "Unknown")
                is_already_identified = (person_id != "Unknown" and person_id is not None)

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
                                raw_id, score = self.face_recognizer.recognize_face(largest_face["embedding"])
                                self.track_last_recognition_frame[track_id] = self.frames_processed
                                
                                if raw_id != "Unknown":
                                    canonical_id, resolved_name = NameResolver.resolve_person(raw_id)
                                    self.track_identities[track_id] = canonical_id
                                    self.track_names[track_id] = resolved_name
                                    self.last_confirmed_resident_id = canonical_id
                                    self.last_confirmed_resident_name = resolved_name
                                    person_id = canonical_id
                                    person_name = resolved_name
                                    logger.info(f"Face recognized for track {track_id}: Name='{resolved_name}', Person ID='{canonical_id}' (Raw ID: {raw_id}, Similarity Score: {score:.4f})")
                                else:
                                    # If already identified, retain identity! Face turned away / eyes closed during sleep does not change identity
                                    if is_already_identified:
                                        logger.debug(f"Track {track_id} face turned/occluded (score {score:.2f}); retaining confirmed identity: {person_name} ({person_id})")
                                    else:
                                        # Track was never identified
                                        if self.last_confirmed_resident_id and len(detections_result.detections) == 1:
                                            # Scene continuity: only one person in scene, link to confirmed resident
                                            self.track_identities[track_id] = self.last_confirmed_resident_id
                                            self.track_names[track_id] = self.last_confirmed_resident_name
                                            person_id = self.last_confirmed_resident_id
                                            person_name = self.last_confirmed_resident_name
                                            logger.info(f"Continuity link for track {track_id} -> {person_name} ({person_id})")
                                        else:
                                            self.track_identities[track_id] = "Unknown"
                                            self.track_names[track_id] = "Unknown"
                                            person_id = "Unknown"
                                            person_name = "Unknown"
                                            if track_id not in self.emitted_unknown_tracks:
                                                self._emit_unknown_event(track_id, score)
                                                self.emitted_unknown_tracks.add(track_id)
                            else:
                                # No face visible in crop (e.g. resident sleeping face-down, turned away, or under blanket)
                                if is_already_identified:
                                    # Retain previously confirmed identity!
                                    pass
                                elif is_new_track:
                                    if self.last_confirmed_resident_id and len(detections_result.detections) == 1:
                                        self.track_identities[track_id] = self.last_confirmed_resident_id
                                        self.track_names[track_id] = self.last_confirmed_resident_name
                                        person_id = self.last_confirmed_resident_id
                                        person_name = self.last_confirmed_resident_name
                                    else:
                                        self.track_identities[track_id] = "Unknown"
                                        self.track_names[track_id] = "Unknown"
                                        person_id = "Unknown"
                                        person_name = "Unknown"

                # 5. Sleep Rule Engine Update
                state, event = self.sleep_detector.update(
                    track_id=track_id,
                    person_id=person_id,
                    overlap_ratio=overlap_ratio,
                    pose_landmarks=pose_landmarks,
                    crop_width=crop_width,
                    crop_height=crop_height,
                    current_time=time.time()
                )
                self.track_sleep_states[track_id] = state

                if event:
                    self._emit_sleep_wake_event(event)

                # 6. Movement detection
                self._calculate_and_emit_movement(track_id, person_id, x1, y1, x2, y2)

        # Prune tracks that have not been seen recently. This prevents a ghost track
        # (left behind after a ByteTrack ID switch or a looping video) from staying in
        # SLEEPING forever and inflating the global sleep timer while the live person
        # is shown as AWAKE.
        removed = self.sleep_detector.prune_stale_tracks(time.time(), max_age_seconds=5.0)
        for tid in removed:
            self.track_sleep_states.pop(tid, None)
            self.track_identities.pop(tid, None)
            self.track_names.pop(tid, None)
            self.track_last_recognition_frame.pop(tid, None)
            self.track_midpoint_history.pop(tid, None)
            self.last_movement_emitted.pop(tid, None)
            self.emitted_unknown_tracks.discard(tid)

        # Draw overlays on live frame for visual feedback
        self._draw_detections(frame, detections_result)

        # 7. Threat Detection: Fall, Fight, Shout
        self._check_fall_fight(frame)
        self._check_shout()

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
        self._post_safety_alert("UNKNOWN_PERSON", "intruder", float(round(1.0 - similarity, 2)))

    def _emit_sleep_wake_event(self, raw_event: dict) -> None:
        event_type = raw_event["event"]
        person_id = raw_event["person_id"]
        track_id = raw_event["track_id"]
        timestamp = raw_event["timestamp"]
        
        data = {}
        if event_type == "wake-up":
            data["sleep_duration"] = raw_event.get("sleep_duration", 0.0)
            
        resolved_name = NameResolver.get_person_name(person_id if person_id != "Unknown" else None)
        logger.info(f"SleepGuardian Alert - {event_type.upper()} detected for {resolved_name or 'Unknown'} (Track: {track_id}, Cam: {self.camera_id})")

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

    def _check_fall_fight(self, frame) -> None:
        if self.frames_processed % 15 == 0:
            # Fall detection
            if self.fall_model is not None:
                try:
                    fall_results = self.fall_model(frame, conf=0.45, verbose=False)
                    if fall_results and len(fall_results[0].boxes) > 0:
                        for box in fall_results[0].boxes:
                            cls_id = int(box.cls[0].item())
                            if cls_id == 0: # 0 is fall
                                track_people = list(self.track_identities.values())
                                person_id = track_people[0] if (len(track_people) > 0 and track_people[0] != "Unknown") else None
                                self._emit_fall_event(person_id, float(box.conf[0].item()))
                                break
                except Exception as ex:
                    logger.error(f"Error in fall detection: {ex}")

            # Fight detection
            if self.fight_model is not None:
                try:
                    fight_results = self.fight_model(frame, conf=0.45, verbose=False)
                    if fight_results and len(fight_results[0].boxes) > 0:
                        for box in fight_results[0].boxes:
                            cls_id = int(box.cls[0].item())
                            if cls_id == 0: # 0 is fight
                                track_people = list(self.track_identities.values())
                                person_id = track_people[0] if (len(track_people) > 0 and track_people[0] != "Unknown") else None
                                self._emit_fight_event(person_id, float(box.conf[0].item()))
                                break
                except Exception as ex:
                    logger.error(f"Error in fight detection: {ex}")

    def _check_shout(self) -> None:
        if self.shout_model is None:
            return
            
        if self.audio_data is not None:
            if self.frames_processed % 30 == 0:
                try:
                    fps = self.fps if self.fps > 0 else 30.0
                    frame_time = self.frames_processed / fps
                    duration = 3.0
                    samples_needed = int(duration * 22050)
                    
                    start_sample = int((frame_time - duration / 2.0) * 22050)
                    end_sample = start_sample + samples_needed
                    
                    if start_sample < 0:
                        start_sample = 0
                        end_sample = samples_needed
                        
                    if end_sample <= len(self.audio_data):
                        audio_window = self.audio_data[start_sample:end_sample]
                        if len(audio_window) < samples_needed:
                            audio_window = np.pad(audio_window, (0, samples_needed - len(audio_window)))
                            
                        mel_spec = librosa.feature.melspectrogram(
                            y=audio_window,
                            sr=22050,
                            n_fft=2048,
                            hop_length=512,
                            n_mels=128
                        )
                        mel_spec_db = librosa.power_to_db(mel_spec, ref=np.max)
                        
                        if mel_spec_db.shape[1] > 130:
                            mel_spec_db = mel_spec_db[:, :130]
                        elif mel_spec_db.shape[1] < 130:
                            mel_spec_db = np.pad(mel_spec_db, ((0, 0), (0, 130 - mel_spec_db.shape[1])))
                            
                        input_tensor = torch.tensor(mel_spec_db, dtype=torch.float32).unsqueeze(0).unsqueeze(0)
                        
                        with torch.no_grad():
                            outputs = self.shout_model(input_tensor)
                            probs = torch.softmax(outputs, dim=1)
                            shout_conf = probs[0, 1].item()
                            
                            if shout_conf > 0.7:
                                track_people = list(self.track_identities.values())
                                person_id = track_people[0] if (len(track_people) > 0 and track_people[0] != "Unknown") else None
                                self._emit_shout_event(person_id, shout_conf)
                except Exception as ex:
                    logger.error(f"Error in shout detection: {ex}")
        else:
            # No audio data available in video stream or file; keep silent (do not inject simulated alerts)
            pass

    def _emit_fall_event(self, person_id: Optional[str], confidence: float) -> None:
        resolved_name = NameResolver.get_person_name(person_id)
        logger.info(f"SleepGuardian Alert - FALL detected for {resolved_name or 'Unknown'} (Confidence: {confidence:.2f})")
        event = Event(
            event="fall",
            camera_id=self.camera_id,
            timestamp=datetime.utcnow().isoformat() + "Z",
            person_id=person_id,
            track_id=None,
            data={"confidence": float(round(confidence, 2))}
        )
        event_manager.publish_event(event)
        self._post_safety_alert("FALL_DETECTED", "fall", confidence)

    def _emit_fight_event(self, person_id: Optional[str], confidence: float) -> None:
        resolved_name = NameResolver.get_person_name(person_id)
        logger.info(f"SleepGuardian Alert - FIGHT detected near {resolved_name or 'Unknown'} (Confidence: {confidence:.2f})")
        event = Event(
            event="fight",
            camera_id=self.camera_id,
            timestamp=datetime.utcnow().isoformat() + "Z",
            person_id=person_id,
            track_id=None,
            data={"confidence": float(round(confidence, 2))}
        )
        event_manager.publish_event(event)
        self._post_safety_alert("FIGHT_DETECTED", "fight", confidence)

    def _emit_shout_event(self, person_id: Optional[str], confidence: float) -> None:
        resolved_name = NameResolver.get_person_name(person_id)
        logger.info(f"SleepGuardian Alert - SHOUT detected from {resolved_name or 'Unknown'} (Confidence: {confidence:.2f})")
        event = Event(
            event="shout",
            camera_id=self.camera_id,
            timestamp=datetime.utcnow().isoformat() + "Z",
            person_id=person_id,
            track_id=None,
            data={"confidence": float(round(confidence, 2))}
        )
        event_manager.publish_event(event)
        self._post_safety_alert("SHOUT_DETECTED", "shout", confidence)

    def _draw_detections(self, frame, detections_result) -> None:
        if not hasattr(detections_result, "detections"):
            return
            
        colors = {
            "person": (34, 197, 94),   # Green
            "bed": (234, 88, 12),      # Blue/Orange
            "chair": (217, 119, 6)
        }
        
        for det in detections_result.detections:
            color = colors.get(det.class_name, (200, 200, 200))
            box = det.box
            x1, y1, x2, y2 = int(box.xmin), int(box.ymin), int(box.xmax), int(box.ymax)
            
            # Draw bounding box
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
            
            if det.class_name == "person" and det.track_id is not None:
                canonical_id = self.track_identities.get(det.track_id, "Unknown")
                resolved = self.track_names.get(det.track_id, NameResolver.get_person_name(canonical_id))
                state = self.track_sleep_states.get(det.track_id, "AWAKE")
                dur_str = ""
                if state in ["SLEEPING", "POSSIBLY_SLEEPING"]:
                    start_ts = self.sleep_detector.sleep_start_timestamps.get(det.track_id)
                    if start_ts:
                        dur_s = int(time.time() - start_ts)
                        dur_str = f" ({dur_s}s)"
                if canonical_id != "Unknown":
                    label = f"{resolved} ({canonical_id}) [{state}]{dur_str}"
                else:
                    label = f"Unknown [{state}]{dur_str}"
            else:
                label = f"{det.class_name} {det.confidence:.2f}"
                
            (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
            cv2.rectangle(frame, (x1, max(0, y1 - th - 8)), (x1 + tw + 6, max(th + 8, y1)), color, -1)
            cv2.putText(frame, label, (x1 + 3, max(th + 2, y1 - 4)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)


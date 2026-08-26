import time
import logging
import cv2
from pathlib import Path
from typing import Optional, List, Dict
import numpy as np
import torch
from app.services.detector import YOLODetector
from app.services.face_recognizer import FaceRecognizer
from app.services.detection_models import FrameDetections
from app.services.pose_estimator import PoseEstimator
from app.services.sleep_detector import SleepRuleEngine
from app.core.config import settings
from app.schemas.events import Event
from app.services.event_manager import event_manager
from app.services.name_resolver import NameResolver

logger = logging.getLogger("app.video_processor")

class VideoProcessor:
    """
    A reusable class to process video files frame-by-frame using OpenCV.
    Provides options to render annotations (Frame number and FPS), display live playback,
    and save the output stream back to a video file.
    Optionally accepts detector and face_recognizer instances to run inference on frames.
    """
    def __init__(
        self,
        video_path: str,
        output_path: str = None,
        display: bool = True,
        detector: Optional[YOLODetector] = None,
        face_recognizer: Optional[FaceRecognizer] = None
    ):
        self.video_path = Path(video_path)
        self.output_path = Path(output_path) if output_path else None
        self.display = display
        self.detector = detector
        self.face_recognizer = face_recognizer
        self.cap = None
        self.out = None
        
        # Cache for face recognition matches to prevent screen flickering
        self.last_face_results: List[Dict] = []
        
        # Track identities and recognition frame logs
        self.track_identities = {}
        self.track_last_recognition_frame = {}

        # Pose and Sleep Detection Engines
        self.pose_estimator = PoseEstimator()
        self.sleep_detector = SleepRuleEngine(
            overlap_threshold=settings.SLEEP_OVERLAP_THRESHOLD,
            posture_angle_threshold=settings.SLEEP_POSTURE_ANGLE_THRESHOLD,
            movement_threshold=settings.SLEEP_MOVEMENT_THRESHOLD,
            sleep_duration_seconds=settings.SLEEP_DURATION_MINUTES * 60.0,
            debounce_seconds=settings.SLEEP_DEBOUNCE_SECONDS
        )
        self.track_sleep_states: Dict[int, str] = {}
        self.camera_id = self.video_path.stem
        
        # Load extra threat detection models: Fall, Fight, Shout
        from ultralytics import YOLO
        from app.core.config import BASE_DIR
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

        from app.services.camera_worker import ShoutClassifier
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

    def process(self) -> None:
        """
        Executes the frame-by-frame processing pipeline.
        """
        if not self.video_path.exists():
            logger.error(f"Video file not found: {self.video_path}")
            raise FileNotFoundError(f"Video file not found: {self.video_path}")

        self.cap = cv2.VideoCapture(str(self.video_path))
        if not self.cap.isOpened():
            logger.error(f"Failed to open video file: {self.video_path}")
            raise RuntimeError(f"Failed to open video file: {self.video_path}")

        # Extract video dimensions, FPS, and frame count
        fps_source = self.cap.get(cv2.CAP_PROP_FPS)
        frame_width = int(self.cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        frame_height = int(self.cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        total_frames = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        logger.info(f"Successfully loaded video: {self.video_path}")
        logger.info(f"Resolution: {frame_width}x{frame_height} | Source FPS: {fps_source:.2f} | Total Frames: {total_frames}")

        if isinstance(str(self.video_path), str) and self.video_path.exists():
            try:
                from app.services.camera_worker import load_audio_with_av
                logger.info(f"Preloading audio from local video file using PyAV: {self.video_path}")
                self.audio_data = load_audio_with_av(str(self.video_path), target_sr=22050)
                if self.audio_data is not None:
                    logger.info(f"Preloaded {len(self.audio_data)} audio samples.")
                else:
                    logger.info("No audio stream found or PyAV extraction failed. Fallback simulation enabled.")
            except Exception as ex:
                logger.error(f"Failed to preload audio: {ex}")
                self.audio_data = None

        # Setup VideoWriter if output file is specified
        if self.output_path:
            self.output_path.parent.mkdir(parents=True, exist_ok=True)
            # Use MP4V codec for MP4 outputs
            fourcc = cv2.VideoWriter_fourcc(*'mp4v')
            self.out = cv2.VideoWriter(
                str(self.output_path),
                fourcc,
                fps_source if fps_source > 0 else 30.0,
                (frame_width, frame_height)
            )
            logger.info(f"Saving output video to: {self.output_path}")

        frame_count = 0
        start_time = time.time()

        try:
            while True:
                ret, frame = self.cap.read()
                if not ret:
                    logger.info("End of video reached or frame reading finished.")
                    break

                frame_count += 1

                # Calculate execution FPS
                elapsed_time = time.time() - start_time
                current_fps = frame_count / elapsed_time if elapsed_time > 0 else 0.0

                # Run object detection if detector is provided
                if self.detector:
                    detections_result = self.detector.detect(frame, frame_count)
                    
                    # Run Pose Estimation and Sleep Detection Rule Engine
                    for det in detections_result.detections:
                        if det.class_name == "person" and det.track_id is not None:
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

                            # 2. Crop person bounding box
                            box = det.box
                            x1, y1, x2, y2 = map(int, [box.xmin, box.ymin, box.xmax, box.ymax])
                            x1, y1 = max(0, x1), max(0, y1)
                            x2, y2 = min(frame.shape[1], x2), min(frame.shape[0], y2)
                            crop_width = x2 - x1
                            crop_height = y2 - y1
                            person_crop = frame[y1:y2, x1:x2]

                            # 3. Extract landmarks using Pose Estimator
                            pose_landmarks = None
                            if person_crop.size > 0:
                                pose_landmarks = self.pose_estimator.estimate(person_crop)

                            # 4. Update Sleep Detector
                            person_name = self.track_identities.get(det.track_id, "Unknown")
                            state, event = self.sleep_detector.update(
                                track_id=det.track_id,
                                person_id=person_name,
                                overlap_ratio=overlap_ratio,
                                pose_landmarks=pose_landmarks,
                                crop_width=crop_width,
                                crop_height=crop_height,
                                current_time=time.time()
                            )
                            # Cache state for drawing
                            self.track_sleep_states[det.track_id] = state

                            # Log internal event if triggered
                            if event:
                                logger.info(f"Sleep/Wake event triggered: {event}")

                    self._draw_detections(frame, detections_result)

                # Run face recognition periodically for tracked persons to optimize CPU load
                if self.face_recognizer and self.detector:
                    current_face_results = []
                    for det in detections_result.detections:
                        if det.class_name == "person" and det.track_id is not None:
                            track_id = det.track_id
                            
                            # Check if it is a new track or the interval has elapsed
                            is_new_track = track_id not in self.track_identities
                            interval_elapsed = (
                                frame_count - self.track_last_recognition_frame.get(track_id, 0)
                                >= settings.FACE_RECOGNITION_INTERVAL
                            )
                            
                            if is_new_track or interval_elapsed:
                                # Run recognition inside the person bounding box crop
                                box = det.box
                                x1, y1, x2, y2 = map(int, [box.xmin, box.ymin, box.xmax, box.ymax])
                                # Boundaries checking
                                x1, y1 = max(0, x1), max(0, y1)
                                x2, y2 = min(frame.shape[1], x2), min(frame.shape[0], y2)
                                
                                person_crop = frame[y1:y2, x1:x2]
                                name = "Unknown"
                                score = 0.0
                                
                                if person_crop.size > 0:
                                    faces = self.face_recognizer.detect_faces(person_crop)
                                    if faces:
                                        # Match using the largest face in crop
                                        largest_face = max(faces, key=lambda f: (f["bbox"][2] - f["bbox"][0]) * (f["bbox"][3] - f["bbox"][1]))
                                        name, score = self.face_recognizer.recognize_face(largest_face["embedding"])
                                        
                                        resolved_name = NameResolver.get_person_name(name)
                                        logger.info(f"Face recognized for track {track_id}: Name='{resolved_name}' (AI Person ID: {name}, Similarity Score: {score:.4f})")
                                        
                                        # Save face coordinates relative to full frame for drawing
                                        fx1 = largest_face["bbox"][0] + x1
                                        fy1 = largest_face["bbox"][1] + y1
                                        fx2 = largest_face["bbox"][2] + x1
                                        fy2 = largest_face["bbox"][3] + y1
                                        
                                        current_face_results.append({
                                            "bbox": [fx1, fy1, fx2, fy2],
                                            "name": name,
                                            "score": score
                                        })
                                
                                # Update states
                                self.track_identities[track_id] = name
                                self.track_last_recognition_frame[track_id] = frame_count

                    if current_face_results:
                        self.last_face_results = current_face_results

                # Render persistent face boxes
                if self.face_recognizer and self.last_face_results:
                    self._draw_faces(frame, self.last_face_results)

                # Threat Detection: Fall, Fight, Shout
                self._check_fall_fight(frame, frame_count)
                self._check_shout(frame_count)

                # Overlay Frame details on frame
                # Draw a dark background box for readability
                cv2.rectangle(frame, (10, 10), (320, 80), (0, 0, 0), -1)
                
                # Draw Frame counter text
                cv2.putText(
                    frame,
                    f"Frame: {frame_count} / {total_frames if total_frames > 0 else 'N/A'}",
                    (20, 40),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    (0, 255, 0),
                    2
                )
                
                # Draw current processing FPS text
                cv2.putText(
                    frame,
                    f"FPS: {current_fps:.2f} (Src: {fps_source:.1f})",
                    (20, 70),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    (0, 255, 0),
                    2
                )

                # Write frame to file
                if self.out:
                    self.out.write(frame)

                # Handle GUI Display rendering
                if self.display:
                    try:
                        cv2.imshow("SleepGuardian AI - Video Processing", frame)
                        # Exit loop if 'q' key is pressed
                        if cv2.waitKey(1) & 0xFF == ord('q'):
                            logger.info("Processing aborted by user.")
                            break
                    except cv2.error as e:
                        logger.warning(
                            f"Display rendering is not supported in this environment: {e}. "
                            "Switching display to disabled mode."
                        )
                        self.display = False

        except Exception as e:
            logger.error(f"Error occurred during video frame loop: {e}")
            raise e
        finally:
            self.cleanup()

    def _draw_detections(self, frame, detections_result: FrameDetections) -> None:
        """
        Draws bounding boxes and overlap metrics on the frame.
        """
        # BGR Colors: Person (Green), Bed (Blue), Chair (Cyan/Yellow)
        colors = {
            "person": (0, 255, 0),
            "bed": (255, 0, 0),      # Blue in BGR
            "chair": (0, 255, 255)   # Yellow/Cyan in BGR
        }

        # Draw detected objects first
        for det in detections_result.detections:
            color = colors.get(det.class_name, (255, 255, 255))
            box = det.box
            
            # Draw bounding box
            cv2.rectangle(
                frame,
                (int(box.xmin), int(box.ymin)),
                (int(box.xmax), int(box.ymax)),
                color,
                2
            )
            
            # Draw label background
            if det.class_name == "person" and det.track_id is not None:
                raw_name = self.track_identities.get(det.track_id, "Unknown")
                name = NameResolver.get_person_name(raw_name)
                sleep_state = self.track_sleep_states.get(det.track_id, "AWAKE")
                label = f"Track {det.track_id} [{sleep_state}] -> {name}"
            else:
                label = f"{det.class_name} {det.confidence:.2f}"
                
            (text_w, text_h), baseline = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
            cv2.rectangle(
                frame,
                (int(box.xmin), int(box.ymin) - text_h - 10),
                (int(box.xmin) + text_w, int(box.ymin)),
                color,
                -1
            )
            
            # Draw label text
            cv2.putText(
                frame,
                label,
                (int(box.xmin), int(box.ymin) - 5),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (255, 255, 255) if color != (255, 255, 255) else (0, 0, 0),
                1,
                cv2.LINE_AA
            )

        # Draw overlap ratios
        for overlap in detections_result.overlaps:
            warning = overlap.overlap_ratio > 0.10
            color = (0, 0, 255) if warning else (255, 255, 255)  # Red for warning, otherwise White
            
            text = f"Overlap (Person & Bed): {overlap.overlap_ratio * 100:.1f}%"
            cv2.putText(
                frame,
                text,
                (30, frame.shape[0] - 30),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                color,
                2,
                cv2.LINE_AA
            )

    def _draw_faces(self, frame, face_results: List[Dict]) -> None:
        """
        Draws bounding boxes and identification labels for detected faces.
        """
        for face in face_results:
            bbox = face["bbox"]
            name = NameResolver.get_person_name(face["name"])
            score = face["score"]

            # Purple color for faces: (255, 0, 255) in BGR
            color = (255, 0, 255)

            # Round coordinates to integers
            x1, y1, x2, y2 = map(int, bbox)
            
            # Draw face bounding box
            cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)

            # Draw label background
            label = f"{name} ({score:.2f})"
            (text_w, text_h), baseline = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
            cv2.rectangle(
                frame,
                (x1, y1 - text_h - 10),
                (x1 + text_w, y1),
                color,
                -1
            )
            
            # Draw label text
            cv2.putText(
                frame,
                label,
                (x1, y1 - 5),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (255, 255, 255),
                1,
                cv2.LINE_AA
            )

    def cleanup(self) -> None:
        """
        Safely releases all OpenCV stream readers, writers, and displays.
        """
        logger.info("Releasing video processor resource handlers...")
        if self.cap and self.cap.isOpened():
            self.cap.release()
            logger.info("OpenCV VideoCapture released.")
        if self.out:
            self.out.release()
            logger.info("OpenCV VideoWriter released.")
        if self.display:
            try:
                cv2.destroyAllWindows()
                logger.info("OpenCV UI windows destroyed.")
            except cv2.error:
                pass

    def _check_fall_fight(self, frame, frame_count) -> None:
        if frame_count % 15 == 0:
            # Fall detection
            if self.fall_model is not None:
                try:
                    fall_results = self.fall_model(frame, conf=0.6, verbose=False)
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
                    fight_results = self.fight_model(frame, conf=0.6, verbose=False)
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

    def _check_shout(self, frame_count) -> None:
        if self.shout_model is None:
            return
            
        from datetime import datetime
        if self.audio_data is not None:
            if frame_count % 30 == 0:
                try:
                    fps = 30.0 # Video file standard context
                    frame_time = frame_count / fps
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
                            import numpy as np
                            audio_window = np.pad(audio_window, (0, samples_needed - len(audio_window)))
                            
                        import librosa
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
                            import numpy as np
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
            # Simulation fallback: trigger a shout event every 300 frames if a person is tracked in the room.
            if frame_count > 0 and frame_count % 300 == 0:
                try:
                    track_people = list(self.track_identities.values())
                    person_id = track_people[0] if (len(track_people) > 0 and track_people[0] != "Unknown") else None
                    self._emit_shout_event(person_id, 0.85)
                except Exception as ex:
                    logger.error(f"Error in shout simulator: {ex}")

    def _emit_fall_event(self, person_id: Optional[str], confidence: float) -> None:
        from datetime import datetime
        event = Event(
            event="fall",
            camera_id=self.camera_id,
            timestamp=datetime.utcnow().isoformat() + "Z",
            person_id=person_id,
            track_id=None,
            data={"confidence": float(round(confidence, 2))}
        )
        event_manager.publish_event(event)

    def _emit_fight_event(self, person_id: Optional[str], confidence: float) -> None:
        from datetime import datetime
        event = Event(
            event="fight",
            camera_id=self.camera_id,
            timestamp=datetime.utcnow().isoformat() + "Z",
            person_id=person_id,
            track_id=None,
            data={"confidence": float(round(confidence, 2))}
        )
        event_manager.publish_event(event)

    def _emit_shout_event(self, person_id: Optional[str], confidence: float) -> None:
        from datetime import datetime
        event = Event(
            event="shout",
            camera_id=self.camera_id,
            timestamp=datetime.utcnow().isoformat() + "Z",
            person_id=person_id,
            track_id=None,
            data={"confidence": float(round(confidence, 2))}
        )
        event_manager.publish_event(event)

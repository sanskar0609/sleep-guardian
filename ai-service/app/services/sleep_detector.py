from collections import deque
import math
import time
import logging
from typing import Dict, List, Optional, Tuple
from pydantic import BaseModel

logger = logging.getLogger("app.sleep_detector")

class SleepState:
    AWAKE = "AWAKE"
    POSSIBLY_SLEEPING = "POSSIBLY_SLEEPING"
    SLEEPING = "SLEEPING"

class SleepRuleEngine:
    """
    A unit-testable state machine and rule engine to evaluate sleep states
    based on person-bed overlap, posture, and rolling movement metrics.
    """
    def __init__(
        self,
        overlap_threshold: float = 0.10,
        posture_angle_threshold: float = 30.0,
        movement_threshold: float = 0.05,
        sleep_duration_seconds: float = 600.0,  # Default: 10 minutes (600 seconds)
        debounce_seconds: float = 5.0
    ):
        self.overlap_threshold = overlap_threshold
        self.posture_angle_threshold = posture_angle_threshold
        self.movement_threshold = movement_threshold
        self.sleep_duration_seconds = sleep_duration_seconds
        self.debounce_seconds = debounce_seconds

        # track_id -> deque of (timestamp, midpoint_x, midpoint_y) in absolute pixel coordinates
        self.track_positions: Dict[int, deque] = {}
        
        # track_id -> SleepState
        self.track_states: Dict[int, str] = {}
        
        # track_id -> timestamp when sleep conditions were first continuously met
        self.sleep_start_timestamps: Dict[int, float] = {}
        
        # track_id -> timestamp when sleep conditions were last met (used for debounce)
        self.last_sleep_condition_met_timestamps: Dict[int, float] = {}

        # track_id -> timestamp when sleep was confirmed
        self.sleep_confirmed_timestamps: Dict[int, float] = {}

        # track_id -> timestamp when wake conditions started being met
        self.wake_attempt_timestamps: Dict[int, float] = {}

        # track_id -> timestamp when person became awake
        self.awake_start_timestamps: Dict[int, float] = {}
        # track_id -> last recorded awake duration in seconds
        self.last_awake_durations: Dict[int, float] = {}
        # track_id -> last recorded sleep duration in seconds
        self.last_sleep_durations: Dict[int, float] = {}

        # Internal list of generated events
        self.emitted_events: List[dict] = []
        
        # track_id -> last calculated movement score
        self.last_movement_scores: Dict[int, float] = {}

        # track_id -> timestamp of the last frame this track was updated
        self.last_update_timestamps: Dict[int, float] = {}

    def update(
        self,
        track_id: int,
        person_id: str,
        overlap_ratio: float,
        pose_landmarks: Optional[Dict[str, Tuple[float, float, float]]],
        crop_width: int,
        crop_height: int,
        current_time: Optional[float] = None
    ) -> Tuple[str, Optional[dict]]:
        """
        Updates the sleep state of a tracked person based on current frame metrics.
        Returns the new state and any transition events generated.
        """
        if current_time is None:
            current_time = time.time()

        # Initialize track states if first time seeing this ID
        if track_id not in self.track_states:
            self.track_states[track_id] = SleepState.AWAKE
            self.track_positions[track_id] = deque(maxlen=300)  # ~10 seconds history at 30 FPS
            self.awake_start_timestamps[track_id] = current_time

        if track_id not in self.awake_start_timestamps and self.track_states.get(track_id) != SleepState.SLEEPING:
            self.awake_start_timestamps[track_id] = current_time

        posture = "unknown"
        spine_angle = 90.0
        midpoint = None

        # 1. Posture Analysis
        if pose_landmarks:
            l_sh = pose_landmarks.get("left_shoulder", (0.0, 0.0, 0.0))
            r_sh = pose_landmarks.get("right_shoulder", (0.0, 0.0, 0.0))
            l_hip = pose_landmarks.get("left_hip", (0.0, 0.0, 0.0))
            r_hip = pose_landmarks.get("right_hip", (0.0, 0.0, 0.0))

            # Check if shoulder and hip keypoints are sufficiently visible
            vis_thresh = 0.5
            if (l_sh[2] > vis_thresh or r_sh[2] > vis_thresh) and (l_hip[2] > vis_thresh or r_hip[2] > vis_thresh):
                # Scale crop landmarks to pixel space for aspect-ratio independent angle calculation
                l_sh_px = (l_sh[0] * crop_width, l_sh[1] * crop_height)
                r_sh_px = (r_sh[0] * crop_width, r_sh[1] * crop_height)
                l_hip_px = (l_hip[0] * crop_width, l_hip[1] * crop_height)
                r_hip_px = (r_hip[0] * crop_width, r_hip[1] * crop_height)

                # Midpoint coordinates in crop-pixel space
                sh_x = (l_sh_px[0] + r_sh_px[0]) / 2.0
                sh_y = (l_sh_px[1] + r_sh_px[1]) / 2.0
                hip_x = (l_hip_px[0] + r_hip_px[0]) / 2.0
                hip_y = (l_hip_px[1] + r_hip_px[1]) / 2.0

                # Midpoint position to track movement
                midpoint = (hip_x, hip_y)

                # Calculate spine angle relative to the horizontal plane (0 degrees = lying horizontal)
                dx = abs(sh_x - hip_x)
                dy = abs(sh_y - hip_y)
                spine_angle = math.degrees(math.atan2(dy, dx))

                if spine_angle < self.posture_angle_threshold:
                    posture = "horizontal"
                else:
                    posture = "upright"

        # 2. Movement Score Calculation
        movement_score = 0.0
        if midpoint:
            history = self.track_positions[track_id]
            history.append((current_time, midpoint[0], midpoint[1]))
            movement_score = self._calculate_movement(history, current_time, crop_height)
        self.last_movement_scores[track_id] = movement_score

        # 3. Rule Evaluation
        on_bed = overlap_ratio >= self.overlap_threshold
        is_horizontal = posture == "horizontal"
        is_still = movement_score < self.movement_threshold

        sleep_conditions_met = on_bed and is_horizontal and is_still
        previous_state = self.track_states[track_id]
        event = None

        # Evaluate states and transitions
        if previous_state == SleepState.SLEEPING:
            # Wake detection rules
            wake_conditions_met = (posture == "upright" or overlap_ratio < self.overlap_threshold)
            
            if wake_conditions_met:
                if track_id not in self.wake_attempt_timestamps:
                    self.wake_attempt_timestamps[track_id] = current_time
                
                wake_attempt_duration = current_time - self.wake_attempt_timestamps[track_id]
                if wake_attempt_duration >= self.debounce_seconds:
                    new_state = SleepState.AWAKE
                else:
                    new_state = SleepState.SLEEPING
            else:
                self.wake_attempt_timestamps.pop(track_id, None)
                new_state = SleepState.SLEEPING
        else:
            # Sleep detection rules (for AWAKE and POSSIBLY_SLEEPING)
            if sleep_conditions_met:
                self.last_sleep_condition_met_timestamps[track_id] = current_time
                
                if track_id not in self.sleep_start_timestamps:
                    self.sleep_start_timestamps[track_id] = current_time

                duration_attempted = current_time - self.sleep_start_timestamps[track_id]

                if duration_attempted >= self.sleep_duration_seconds:
                    new_state = SleepState.SLEEPING
                    self.sleep_confirmed_timestamps[track_id] = self.sleep_start_timestamps[track_id]
                else:
                    # Snapshot the awake time the moment sleep conditions are first met,
                    # so the "awake" counter freezes here instead of resetting to 0 once
                    # sleep is confirmed.
                    if previous_state == SleepState.AWAKE:
                        start_ts = self.awake_start_timestamps.get(track_id)
                        if start_ts is not None:
                            self.last_awake_durations[track_id] = max(0.0, current_time - start_ts)
                    new_state = SleepState.POSSIBLY_SLEEPING
            else:
                # Check debounce time to prevent flickering out of possibly sleeping state
                last_met_time = self.last_sleep_condition_met_timestamps.get(track_id, 0.0)
                time_since_last_met = current_time - last_met_time

                if time_since_last_met < self.debounce_seconds:
                    new_state = previous_state
                else:
                    new_state = SleepState.AWAKE
                    self.sleep_start_timestamps.pop(track_id, None)
                    if previous_state == SleepState.POSSIBLY_SLEEPING:
                        # Sleep was never confirmed; resume the awake clock from the
                        # snapshot so it continues counting without a jump or reset.
                        snapshot = self.last_awake_durations.get(track_id, 0.0)
                        self.awake_start_timestamps[track_id] = current_time - snapshot

        self.track_states[track_id] = new_state
        self.last_update_timestamps[track_id] = current_time

        # Emit events on transitions
        if new_state == SleepState.SLEEPING and previous_state != SleepState.SLEEPING:
            # Transition to SLEEPING -> sleep-start
            if track_id in self.awake_start_timestamps:
                # If sleep went through POSSIBLY_SLEEPING, the awake duration was
                # already snapshotted at that moment; don't overwrite it here.
                if previous_state == SleepState.AWAKE:
                    self.last_awake_durations[track_id] = max(0.0, current_time - self.awake_start_timestamps[track_id])
                self.awake_start_timestamps.pop(track_id, None)

            iso_timestamp = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(current_time))
            event = {
                "event": "sleep-start",
                "person_id": person_id,
                "track_id": str(track_id),
                "timestamp": iso_timestamp
            }
            self.emitted_events.append(event)
            logger.info(f"Sleep Event Emitted: {event}")

        elif previous_state == SleepState.SLEEPING and new_state == SleepState.AWAKE:
            # Transition from SLEEPING to AWAKE -> wake-up
            sleep_start_ts = self.sleep_confirmed_timestamps.get(track_id, current_time)
            sleep_duration = current_time - sleep_start_ts
            self.last_sleep_durations[track_id] = max(0.0, sleep_duration)
            self.awake_start_timestamps[track_id] = current_time
            
            sleep_start_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(sleep_start_ts))
            wake_time_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(current_time))
            timestamp_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(current_time))
            
            event = {
                "event": "wake-up",
                "person_id": person_id,
                "track_id": str(track_id),
                "timestamp": timestamp_iso,
                "sleep_start": sleep_start_iso,
                "wake_time": wake_time_iso,
                "sleep_duration": float(round(sleep_duration, 2))
            }
            self.emitted_events.append(event)
            logger.info(f"Wake Event Emitted: {event}")
            
            # Clean up all tracking states for this track
            self.sleep_start_timestamps.pop(track_id, None)
            self.sleep_confirmed_timestamps.pop(track_id, None)
            self.wake_attempt_timestamps.pop(track_id, None)
            self.last_sleep_condition_met_timestamps.pop(track_id, None)

        return new_state, event

    def prune_stale_tracks(self, current_time: Optional[float] = None, max_age_seconds: float = 5.0) -> List[int]:
        """
        Removes track state that has not been updated for `max_age_seconds`.

        Without this, when ByteTrack assigns a new ID to a person (or a looping video
        restarts), the previous track stays frozen in SLEEPING forever and its sleep
        timer keeps increasing even though the person is now awake. Returns the pruned IDs.
        """
        if current_time is None:
            current_time = time.time()

        stale = [
            tid for tid, ts in self.last_update_timestamps.items()
            if current_time - ts > max_age_seconds
        ]

        for tid in stale:
            self.track_states.pop(tid, None)
            self.track_positions.pop(tid, None)
            self.sleep_start_timestamps.pop(tid, None)
            self.sleep_confirmed_timestamps.pop(tid, None)
            self.last_sleep_condition_met_timestamps.pop(tid, None)
            self.wake_attempt_timestamps.pop(tid, None)
            self.awake_start_timestamps.pop(tid, None)
            self.last_movement_scores.pop(tid, None)
            self.last_update_timestamps.pop(tid, None)
            # Keep last_sleep_durations / last_awake_durations for reporting continuity

        if stale:
            logger.debug(f"Pruned {len(stale)} stale sleep track(s): {stale}")
        return stale

    def get_sleep_duration(self, track_id: int, current_time: Optional[float] = None) -> float:
        if current_time is None:
            current_time = time.time()
        st = self.track_states.get(track_id)
        if st in [SleepState.SLEEPING, SleepState.POSSIBLY_SLEEPING]:
            start_ts = self.sleep_start_timestamps.get(track_id)
            if start_ts:
                return max(0.0, current_time - start_ts)
        return float(self.last_sleep_durations.get(track_id, 0.0))

    def get_awake_duration(self, track_id: int, current_time: Optional[float] = None) -> float:
        if current_time is None:
            current_time = time.time()
        # While genuinely AWAKE, report the live accumulated time. Once sleep
        # conditions are first met (POSSIBLY_SLEEPING) the duration is snapshotted
        # and stays frozen, so the awake counter persists instead of resetting to 0.
        st = self.track_states.get(track_id)
        if st == SleepState.AWAKE:
            start_ts = self.awake_start_timestamps.get(track_id)
            if start_ts is not None:
                return max(0.0, current_time - start_ts)
        return float(self.last_awake_durations.get(track_id, 0.0))

    def _calculate_movement(self, history: deque, current_time: float, scale: float = 1.0) -> float:
        """
        Calculates the average distance moved per second over a 10-second rolling window,
        normalised by the person's height (crop height) so the score is independent of
        how large the person appears in frame.

        Returns units of "person-heights per second". A causal median filter is applied
        to suppress per-frame pose-estimation jitter which otherwise swamps true motion.
        """
        if len(history) < 3:
            return 0.0

        # Filter points within a 10-second rolling window
        rolling_window_sec = 10.0
        valid_points = [pt for pt in history if current_time - pt[0] <= rolling_window_sec]

        if len(valid_points) < 3:
            return 0.0

        # Causal median smoothing (window <= 5) over each axis to reject landmark jitter
        win = min(5, len(valid_points))
        xs = [p[1] for p in valid_points]
        ys = [p[2] for p in valid_points]
        sm_x, sm_y = [], []
        for i in range(len(valid_points)):
            lo = max(0, i - win + 1)
            sx = sorted(xs[lo:i + 1])
            sy = sorted(ys[lo:i + 1])
            sm_x.append(sx[len(sx) // 2])
            sm_y.append(sy[len(sy) // 2])

        total_distance = 0.0
        for i in range(1, len(valid_points)):
            dx = sm_x[i] - sm_x[i-1]
            dy = sm_y[i] - sm_y[i-1]
            total_distance += math.sqrt(dx*dx + dy*dy)

        # Normalize by window duration and person height
        dt = valid_points[-1][0] - valid_points[0][0]
        if dt > 0.0:
            return total_distance / dt / max(1.0, float(scale))
        return 0.0

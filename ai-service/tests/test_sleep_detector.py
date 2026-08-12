import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

import unittest
import time
from app.services.sleep_detector import SleepRuleEngine, SleepState

class TestSleepRuleEngine(unittest.TestCase):
    def setUp(self):
        # Initialize engine with short thresholds for testing
        self.engine = SleepRuleEngine(
            overlap_threshold=0.10,
            posture_angle_threshold=30.0,
            movement_threshold=1.0,  # pixels/sec
            sleep_duration_seconds=3.0,  # 3 seconds for sleep confirmation
            debounce_seconds=1.5
        )
        
        # Horizontal layout: shoulders at Y=0.5, hips at Y=0.5 (angle = 0 deg)
        self.horizontal_landmarks = {
            "left_shoulder": (0.2, 0.5, 0.9),
            "right_shoulder": (0.3, 0.5, 0.9),
            "left_hip": (0.7, 0.5, 0.9),
            "right_hip": (0.8, 0.5, 0.9),
        }

        # Upright layout: shoulders at X=0.5, hips at X=0.5 (angle = 90 deg)
        self.upright_landmarks = {
            "left_shoulder": (0.5, 0.2, 0.9),
            "right_shoulder": (0.5, 0.3, 0.9),
            "left_hip": (0.5, 0.7, 0.9),
            "right_hip": (0.5, 0.8, 0.9),
        }

    def test_scenario_1_normal_sleep(self):
        """
        Scenario 1: Normal Sleep transition
        Awake -> Possibly Sleeping -> Sleeping (produces sleep-start event)
        """
        # Step 1: Initial state (AWAKE)
        state, event = self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 100.0)
        self.assertEqual(state, SleepState.POSSIBLY_SLEEPING)
        self.assertIsNone(event)

        # Step 2: Keep sleep conditions for 2 seconds (not enough)
        state, event = self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 102.0)
        self.assertEqual(state, SleepState.POSSIBLY_SLEEPING)
        self.assertIsNone(event)

        # Step 3: Keep sleep conditions past 3.0s duration threshold
        state, event = self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 103.5)
        self.assertEqual(state, SleepState.SLEEPING)
        self.assertIsNotNone(event)
        self.assertEqual(event["event"], "sleep-start")
        self.assertEqual(event["person_id"], "Rahul")
        self.assertEqual(event["track_id"], "1")

    def test_scenario_2_short_movement(self):
        """
        Scenario 2: Short movement spike
        While sleeping, a short spike in movement (e.g. keypoint noise) 
        shorter than the debounce window does not trigger awake state.
        """
        # 1. Establish SLEEPING state
        self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 100.0)
        self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 102.0)
        state, event = self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 103.5)
        self.assertEqual(state, SleepState.SLEEPING)

        # 2. Add a movement spike (e.g. by changing the coordinates of hips slightly, but keeping posture horizontal)
        shifted_landmarks = {
            "left_shoulder": (0.2, 0.5, 0.9),
            "right_shoulder": (0.3, 0.5, 0.9),
            "left_hip": (0.7, 0.55, 0.9),  # Slight shift
            "right_hip": (0.8, 0.55, 0.9),
        }
        # We update 0.5 seconds later (well inside the 1.5s debounce period)
        state, event = self.engine.update(1, "Rahul", 0.20, shifted_landmarks, 100, 100, 104.0)
        
        # Should remain SLEEPING (debounce protection)
        self.assertEqual(state, SleepState.SLEEPING)
        self.assertIsNone(event)

    def test_scenario_3_sitting_on_bed(self):
        """
        Scenario 3: Sitting on Bed
        While sleeping, posture becomes upright but remains on bed.
        After debounce, transitions to AWAKE and generates wake-up event.
        """
        # 1. Establish SLEEPING state
        self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 100.0)
        self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 102.0)
        state, event = self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 103.5)
        self.assertEqual(state, SleepState.SLEEPING)

        # 2. Change posture to upright (Sitting on bed)
        # Advance 0.5 seconds (inside debounce)
        state, event = self.engine.update(1, "Rahul", 0.20, self.upright_landmarks, 100, 100, 104.0)
        self.assertEqual(state, SleepState.SLEEPING)
        self.assertIsNone(event)

        # 3. Upright posture continues past debounce (1.6s > 1.5s since wake start)
        state, event = self.engine.update(1, "Rahul", 0.20, self.upright_landmarks, 100, 100, 105.6)
        
        # Transitions to AWAKE and triggers wake-up event
        self.assertEqual(state, SleepState.AWAKE)
        self.assertIsNotNone(event)
        self.assertEqual(event["event"], "wake-up")
        self.assertEqual(event["person_id"], "Rahul")
        self.assertEqual(event["track_id"], "1")
        self.assertEqual(event["sleep_start"], "1970-01-01T00:01:40Z") # Time 100.0
        self.assertEqual(event["wake_time"], "1970-01-01T00:01:45Z")  # Time 105.6
        self.assertEqual(event["sleep_duration"], 5.6)               # 105.6 - 100.0

    def test_scenario_4_getting_out_of_bed(self):
        """
        Scenario 4: Getting out of Bed
        While sleeping, person leaves the bed (overlap drops to 0.0).
        After debounce, transitions to AWAKE and generates wake-up event.
        """
        # 1. Establish SLEEPING state
        self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 100.0)
        self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 102.0)
        state, event = self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 103.5)
        self.assertEqual(state, SleepState.SLEEPING)

        # 2. Leave the bed (overlap = 0.0)
        # Advance 1.0 seconds (inside debounce)
        state, event = self.engine.update(1, "Rahul", 0.0, self.horizontal_landmarks, 100, 100, 104.5)
        self.assertEqual(state, SleepState.SLEEPING)
        self.assertIsNone(event)

        # 3. Off bed continues past debounce (2.0s > 1.5s since wake start)
        state, event = self.engine.update(1, "Rahul", 0.0, self.horizontal_landmarks, 100, 100, 106.5)
        
        # Transitions to AWAKE and triggers wake-up event
        self.assertEqual(state, SleepState.AWAKE)
        self.assertIsNotNone(event)
        self.assertEqual(event["event"], "wake-up")
        self.assertEqual(event["sleep_duration"], 6.5) # 106.5 - 100.0

    def test_scenario_5_temporary_detection_failure(self):
        """
        Scenario 5: Temporary Detection Failure
        While sleeping, pose landmarks are temporarily lost (pose_landmarks = None).
        Shorter than the debounce window does not trigger awake state.
        """
        # 1. Establish SLEEPING state
        self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 100.0)
        self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 102.0)
        state, event = self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 103.5)
        self.assertEqual(state, SleepState.SLEEPING)

        # 2. Landmarks are lost (flicker/occlusion -> None)
        # Advance 0.8 seconds (inside debounce)
        state, event = self.engine.update(1, "Rahul", 0.20, None, 100, 100, 104.3)
        self.assertEqual(state, SleepState.SLEEPING)
        self.assertIsNone(event)

        # 3. Landmarks recover
        state, event = self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 105.0)
        # Should remain SLEEPING, resetting wake attempt timer
        self.assertEqual(state, SleepState.SLEEPING)
        self.assertIsNone(event)

    def test_scenario_6_long_detection_failure(self):
        """
        Scenario 6: Long Detection Failure (occlusion/blanket cover)
        While sleeping, pose landmarks are lost for longer than the debounce window
        but the person remains on the bed. They should remain in SLEEPING state.
        """
        # 1. Establish SLEEPING state
        self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 100.0)
        self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 102.0)
        state, event = self.engine.update(1, "Rahul", 0.20, self.horizontal_landmarks, 100, 100, 103.5)
        self.assertEqual(state, SleepState.SLEEPING)

        # 2. Landmarks are lost (pose_landmarks = None)
        # Advance 5.0 seconds (longer than the 1.5s debounce period)
        # However, they are still on the bed (overlap = 0.20 >= 0.10)
        state, event = self.engine.update(1, "Rahul", 0.20, None, 100, 100, 108.5)
        
        # They should remain SLEEPING and no event is generated
        self.assertEqual(state, SleepState.SLEEPING)
        self.assertIsNone(event)

if __name__ == "__main__":
    unittest.main()

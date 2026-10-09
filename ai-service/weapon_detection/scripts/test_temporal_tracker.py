import unittest
import time
from temporal_tracker import TemporalTracker

class TestTemporalTracker(unittest.TestCase):
    def setUp(self):
        # conf_thresh=0.5, conf=3, max_missing=2, cooldown=10s
        self.tracker = TemporalTracker(0.5, 3, 2, 10.0)
        self.start_time = 1000.0

    def test_consecutive_detection(self):
        # Frame 1
        alerts = self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}], current_time=self.start_time)
        self.assertEqual(alerts, [])
        # Frame 2
        alerts = self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}], current_time=self.start_time + 1)
        self.assertEqual(alerts, [])
        # Frame 3 - Should trigger
        alerts = self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}], current_time=self.start_time + 2)
        self.assertEqual(alerts, ["KNIFE_DETECTED"])
        
    def test_intermittent_detection(self):
        # Setup: missing 1 frame shouldn't reset count
        self.tracker.update([{"track_id": 1, "class": "Pistol", "conf": 0.9}], current_time=self.start_time)
        self.tracker.update([{"track_id": 1, "class": "Pistol", "conf": 0.9}], current_time=self.start_time + 1)
        
        # Frame 3: Missing (missing = 1)
        alerts = self.tracker.update([], current_time=self.start_time + 2)
        self.assertEqual(alerts, [])
        
        # Frame 4: Missing (missing = 2)
        alerts = self.tracker.update([], current_time=self.start_time + 3)
        self.assertEqual(alerts, [])
        
        # Frame 5: Reappears! count becomes 3 -> alerts
        alerts = self.tracker.update([{"track_id": 1, "class": "Pistol", "conf": 0.9}], current_time=self.start_time + 4)
        self.assertEqual(alerts, ["PISTOL_DETECTED"])

    def test_object_disappearance(self):
        # Setup: Disappears before confirmation (missing > 2)
        self.tracker.update([{"track_id": 2, "class": "Purse", "conf": 0.8}], current_time=self.start_time)
        self.tracker.update([{"track_id": 2, "class": "Purse", "conf": 0.8}], current_time=self.start_time + 1)
        
        # Frame 3, 4, 5 missing (missing becomes 3 > max 2) -> candidate discarded
        self.tracker.update([], current_time=self.start_time + 2)
        self.tracker.update([], current_time=self.start_time + 3)
        self.tracker.update([], current_time=self.start_time + 4)
        
        # Frame 6 Reappears, but it requires 3 more consecutive frames now because it was deleted
        alerts = self.tracker.update([{"track_id": 2, "class": "Purse", "conf": 0.8}], current_time=self.start_time + 5)
        self.assertEqual(alerts, [])
        
    def test_cooldown(self):
        # Trigger an alert
        self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}], current_time=self.start_time)
        self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}], current_time=self.start_time + 1)
        alerts = self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}], current_time=self.start_time + 2)
        self.assertEqual(alerts, ["KNIFE_DETECTED"])
        
        # Next frame, should NOT alert due to active 10s cooldown
        alerts = self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}], current_time=self.start_time + 3)
        self.assertEqual(alerts, [])
        
        # Wait 11 seconds, object still there, SHOULD alert again
        alerts = self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}], current_time=self.start_time + 14)
        self.assertEqual(alerts, ["KNIFE_DETECTED"])
        
    def test_multiple_objects(self):
        # Two tracks of the same class accumulating at different times
        self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}], current_time=self.start_time)
        self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}, {"track_id": 2, "class": "Knife", "conf": 0.9}], current_time=self.start_time + 1)
        
        # Track 1 hits 3 frames -> Alert
        alerts = self.tracker.update([{"track_id": 1, "class": "Knife", "conf": 0.9}, {"track_id": 2, "class": "Knife", "conf": 0.9}], current_time=self.start_time + 2)
        self.assertEqual(alerts, ["KNIFE_DETECTED"])
        
        # Track 2 hits 3 frames in the next frame. But cooldown is active for "Knife", so NO alert!
        alerts = self.tracker.update([{"track_id": 2, "class": "Knife", "conf": 0.9}], current_time=self.start_time + 3)
        self.assertEqual(alerts, [])
        
    def test_simultaneous_pistol_and_knife(self):
        # Both appear together for 3 frames
        self.tracker.update([
            {"track_id": 1, "class": "Pistol", "conf": 0.9}, 
            {"track_id": 2, "class": "Knife", "conf": 0.9}
        ], current_time=self.start_time)
        
        self.tracker.update([
            {"track_id": 1, "class": "Pistol", "conf": 0.9}, 
            {"track_id": 2, "class": "Knife", "conf": 0.9}
        ], current_time=self.start_time + 1)
        
        alerts = self.tracker.update([
            {"track_id": 1, "class": "Pistol", "conf": 0.9}, 
            {"track_id": 2, "class": "Knife", "conf": 0.9}
        ], current_time=self.start_time + 2)
        
        # Both should trigger since they are different classes and have independent cooldowns
        self.assertIn("PISTOL_DETECTED", alerts)
        self.assertIn("KNIFE_DETECTED", alerts)

if __name__ == "__main__":
    unittest.main()

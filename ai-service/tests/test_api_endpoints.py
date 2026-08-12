import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent.parent))

import unittest
from unittest.mock import MagicMock, patch
import time
import io
import numpy as np
import cv2
from fastapi.testclient import TestClient
from app.main import app
from app.services.camera_manager import camera_manager
from app.services.event_manager import event_manager

class TestAPIEndpoints(unittest.TestCase):
    def _get_valid_image_bytes(self):
        # Create a simple 2x2 white image
        img = np.ones((2, 2, 3), dtype=np.uint8) * 255
        _, encoded = cv2.imencode(".jpg", img)
        return encoded.tobytes()

    def setUp(self):
        # Create a TestClient for FastAPI
        self.client = TestClient(app)
        
        # Clean up any active camera workers before starting a test
        camera_manager.shutdown()
        event_manager.clear_history()

        # Mock the global detector and face_recognizer in app.state
        app.state.detector = MagicMock()
        app.state.face_recognizer = MagicMock()

    def tearDown(self):
        # Shut down camera workers on completion
        camera_manager.shutdown()
        event_manager.clear_history()

    def test_health_endpoint(self):
        """
        Verify GET /health returns successful status and model load states.
        """
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["service"], "sleepguardian-ai")
        self.assertTrue(data["models"]["yolo"])
        self.assertTrue(data["models"]["face_recognition"])

    def test_face_registration(self):
        """
        Verify POST /register-face succeeds when face is detected.
        """
        # Mock register_person to return 1 (indicating success)
        app.state.face_recognizer.register_person.return_value = 1
        
        # Prepare mock image upload data
        img_data = b"fake-jpg-binary"
        file = {"file": ("face.jpg", io.BytesIO(img_data), "image/jpeg")}
        form_data = {"person_id": "Rahul"}
        
        response = self.client.post("/register-face", data=form_data, files=file)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["person_id"], "Rahul")
        self.assertEqual(data["message"], "Face registered successfully")

    def test_face_registration_failure(self):
        """
        Verify POST /register-face returns 400 Bad Request on failure.
        """
        # Mock register_person to return 0 (no face detected)
        app.state.face_recognizer.register_person.return_value = 0
        
        file = {"file": ("face.jpg", io.BytesIO(b"fake-jpg-binary"), "image/jpeg")}
        form_data = {"person_id": "Rahul"}
        
        response = self.client.post("/register-face", data=form_data, files=file)
        self.assertEqual(response.status_code, 400)
        self.assertIn("registration failed", response.json()["detail"].lower())

    def test_face_recognition(self):
        """
        Verify POST /recognize matches a registered person.
        """
        # Mock detect_faces to find one face
        app.state.face_recognizer.detect_faces.return_value = [
            {"bbox": [10, 10, 100, 100], "embedding": np.zeros(512)}
        ]
        # Mock recognize_face to return a match
        app.state.face_recognizer.recognize_face.return_value = ("Rahul", 0.91)
        
        file = {"file": ("test.jpg", io.BytesIO(self._get_valid_image_bytes()), "image/jpeg")}
        response = self.client.post("/recognize", files=file)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["person_id"], "Rahul")
        self.assertEqual(data["similarity"], 0.91)

    def test_face_recognition_no_match(self):
        """
        Verify POST /recognize returns null person_id when similarity is low.
        """
        app.state.face_recognizer.detect_faces.return_value = [
            {"bbox": [10, 10, 100, 100], "embedding": np.zeros(512)}
        ]
        # Similarity score 0.32 is below threshold, returns Unknown
        app.state.face_recognizer.recognize_face.return_value = ("Unknown", 0.32)
        
        file = {"file": ("test.jpg", io.BytesIO(self._get_valid_image_bytes()), "image/jpeg")}
        response = self.client.post("/recognize", files=file)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertIsNone(data["person_id"])
        self.assertEqual(data["similarity"], 0.32)

    @patch("cv2.VideoCapture")
    def test_camera_start_stop_status(self, mock_video_capture):
        """
        Test starting, querying status, and stopping a camera worker thread.
        """
        # Configure cv2.VideoCapture mock to simulate successful stream opening
        mock_cap = MagicMock()
        mock_cap.isOpened.return_value = True
        mock_cap.read.return_value = (True, np.zeros((480, 640, 3), dtype=np.uint8))
        mock_cap.get.return_value = 30.0 # 30 FPS
        mock_video_capture.return_value = mock_cap

        # 1. Start camera
        payload = {"camera_id": "cam-001", "source": "videos/test1.mp4"}
        response = self.client.post("/start-camera", json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["camera_id"], "cam-001")
        self.assertEqual(data["status"], "running")

        # Let the thread run for a brief moment
        time.sleep(0.5)

        # 2. Query status
        response = self.client.get("/camera/cam-001/status")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["camera_id"], "cam-001")
        self.assertIn(data["status"], ["running", "starting"])
        self.assertGreaterEqual(data["frames_processed"], 0)

        # 3. Stop camera
        response = self.client.post("/stop-camera", json={"camera_id": "cam-001"})
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["success"])
        self.assertEqual(data["status"], "stopped")

    @patch("cv2.VideoCapture")
    def test_multiple_isolated_cameras(self, mock_video_capture):
        """
        Verify multiple camera workers can run in parallel without interfering.
        """
        mock_cap = MagicMock()
        mock_cap.isOpened.return_value = True
        mock_cap.read.return_value = (True, np.zeros((480, 640, 3), dtype=np.uint8))
        mock_cap.get.return_value = 30.0
        mock_video_capture.return_value = mock_cap

        # Start Camera 1
        res1 = self.client.post("/start-camera", json={"camera_id": "cam-001", "source": "videos/test1.mp4"})
        self.assertEqual(res1.status_code, 200)

        # Start Camera 2
        res2 = self.client.post("/start-camera", json={"camera_id": "cam-002", "source": "videos/test.mp4"})
        self.assertEqual(res2.status_code, 200)

        # Check that both exist in camera_manager
        self.assertIn("cam-001", camera_manager.workers)
        self.assertIn("cam-002", camera_manager.workers)

        # Stop Camera 1 and check that Camera 2 is unaffected
        self.client.post("/stop-camera", json={"camera_id": "cam-001"})
        self.assertNotIn("cam-001", camera_manager.workers)
        self.assertIn("cam-002", camera_manager.workers)

    def test_invalid_camera_operations(self):
        """
        Verify correct HTTP error codes for invalid requests.
        """
        # Stop non-existent camera
        response = self.client.post("/stop-camera", json={"camera_id": "cam-missing"})
        self.assertEqual(response.status_code, 404)

        # Status of non-existent camera
        response = self.client.get("/camera/cam-missing/status")
        self.assertEqual(response.status_code, 404)

    @patch("cv2.VideoCapture")
    def test_duplicate_camera_start(self, mock_video_capture):
        """
        Verify POST /start-camera returns 409 Conflict if started twice.
        """
        mock_cap = MagicMock()
        mock_cap.isOpened.return_value = True
        mock_cap.read.return_value = (True, np.zeros((480, 640, 3), dtype=np.uint8))
        mock_cap.get.return_value = 30.0
        mock_video_capture.return_value = mock_cap

        payload = {"camera_id": "cam-001", "source": "videos/test1.mp4"}
        res1 = self.client.post("/start-camera", json=payload)
        self.assertEqual(res1.status_code, 200)

        # Start same camera again
        res2 = self.client.post("/start-camera", json=payload)
        self.assertEqual(res2.status_code, 409)
        self.assertIn("already running", res2.json()["detail"].lower())

    @patch("cv2.VideoCapture")
    def test_camera_offline_event_generation(self, mock_video_capture):
        """
        Verify that a failing camera stream generates a 'camera-offline' event.
        """
        # Configure Capture mock to fail to open
        mock_cap = MagicMock()
        mock_cap.isOpened.return_value = False
        mock_video_capture.return_value = mock_cap

        payload = {"camera_id": "cam-offline-test", "source": "invalid_source.mp4"}
        self.client.post("/start-camera", json=payload)

        # Let the background thread loop run
        time.sleep(0.3)

        # Check if the camera-offline event was recorded in event_manager history
        history = event_manager.get_history()
        offline_events = [ev for ev in history if ev.event == "camera-offline"]
        self.assertGreaterEqual(len(offline_events), 1)
        self.assertEqual(offline_events[0].camera_id, "cam-offline-test")
        self.assertEqual(offline_events[0].data["reason"], "failed to open source")

if __name__ == "__main__":
    unittest.main()

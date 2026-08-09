# SleepGuardian AI Service

This is the Python AI microservice for the SleepGuardian system, built with FastAPI. It is responsible for handling CCTV video stream processing, object detection (YOLOv11), face recognition (InsightFace), tracking (ByteTrack), and posture/sleep analysis (MediaPipe).

## Prerequisites

* Python 3.11+ installed.

## Setup Instructions

### 1. Create a Virtual Environment

Navigate to the `ai-service` folder and create a virtual environment:

```bash
cd sleep-guardian/ai-service
python -m venv venv
```

### 2. Activate the Virtual Environment

* **Windows (PowerShell)**:
  ```powershell
  .\venv\Scripts\Activate.ps1
  ```
* **Windows (Command Prompt)**:
  ```cmd
  .\venv\Scripts\activate.bat
  ```
* **macOS / Linux**:
  ```bash
  source venv/bin/activate
  ```

### 3. Install Dependencies

Install the pinned production-ready libraries:

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Copy the `.env.example` file to `.env`:

```bash
copy .env.example .env
```

You can customize host, port, logging levels, YOLO parameters, and Face Recognition configurations inside the `.env` file.

---

## Running the Services

### 1. FastAPI Web Server (Health Check API)

To run the web service:

```bash
python run.py
```

By default, the server runs on `http://127.0.0.1:8000`. On startup, it automatically loads and caches the YOLOv11 and InsightFace models to be ready for processing.

You can inspect:
* **Health Endpoint**: `http://127.0.0.1:8000/health`
* **Swagger UI Documentation**: `http://127.0.0.1:8000/docs`

---

### 2. Standalone Video Input Processor (OpenCV + YOLOv11 + ByteTrack + InsightFace)

To test target detection, tracking, and face recognition on recorded local MP4 files:

```bash
python run_video.py
```

#### CLI Options:
* `--video <path>`: Specifies path to a custom input `.mp4` file (e.g., `--video videos/test1.mp4`).
* `--no-display`: Disables GUI windows (ideal for headless setups or server tests).

Example of running on a custom video containing a person, bed, or chairs:
```bash
python run_video.py --video videos/test1.mp4
```

---

### 3. Face Registration & Testing CLI

A dedicated script is available to register face photos and run face recognition:

#### Register a Person:
Place a face photo (e.g., `john_doe.jpg`) in the folder and run:
```bash
python run_face_test.py --register john_doe --image videos/john_doe.jpg
```
This detects the face, extracts the 512-d embedding template, and stores it inside `data/embeddings.pkl`.

#### Test Face Recognition on Video:
```bash
python run_face_test.py --video videos/test1.mp4
```

---

### 4. System Pipeline Validation Suite

To run the complete automated validation suite testing Video Reading (Step 1), YOLO Detection + ByteTrack (Step 2), and Face Recognition (Step 3):

```bash
python validate_pipeline.py
```

#### Verification Suite Flow:
1. **Video Tests**: Verifies that video opens, frames are decoded, FPS is measured, and file releases properly without resource leaks.
2. **YOLO + ByteTrack Tests**: Evaluates detection of target classes (`person`, `bed`, `chair`), validates bounding box/confidence, measures person-to-bed overlap, and checks that ByteTrack tracking assigns stable `track_id`s across frames.
3. **Face Recognition Tests**: Automatically registers test face `john_doe.jpg`, performs matching verification, tests no-face frame responses, and checks `"Unknown"` classification.

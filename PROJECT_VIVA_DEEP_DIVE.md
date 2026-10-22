# SleepGuardian AI - Viva Deep Dive

Complete technical reference for the models, decision criteria, training, measured accuracy,
current defects, project structure, limitations, and future scope.

Prepared: 23 October 2026
Repository: `/Users/aditimittal/Downloads/Megaproject/sleep-guardian`

This document separates three kinds of statements:

- **Measured** - reproduced on this machine during this review (commands and numbers included).
- **Artifact** - read from a metrics file or checkpoint shipped with the repo.
- **Not measured** - no labelled test set exists in the repo; a methodology is proposed.

---

## 0. TL;DR

| Question | Short answer |
|---|---|
| What actually detects sleep? | Not a neural classifier. A rule engine (`SleepRuleEngine`) combining YOLO11 person/bed overlap, YOLOv8-pose spine angle, and a normalized stillness score. |
| Is the trained sleep classifier used? | No. `sleep_yolo_training/models/best.pt` exists and `SleepClassifier` is implemented, but nothing instantiates it. |
| Why does fall fire on a sleeping resident? | `sg_fall.pt` is a pose classifier that treats "lying horizontal" as fall-like. It runs on the whole frame every 15 frames with no bed/floor context, no temporal confirmation, and no sleep-state gate. Measured: 20 of 77 sampled frames (26%) of a person sleeping in bed were labelled `fall` at conf >= 0.45. |
| Why does fight not fire? | It is scene-dependent, not universally broken. Measured at runtime cadence (every 15th frame, conf 0.45): 4 positive hits on `2_people.mov` (up to 0.85), but zero class-0 detections on `overlap_fight.mov`. Runtime also uses whole-frame inference and a single frame, with no temporal confirmation. |
| Why does shout not fire? | `av` is in `requirements.txt` but not installed in the venv, and `ffmpeg`/`ffprobe` are absent. Every local video decodes to `None` audio, so `_check_shout` returns immediately. Live RTSP/webcam frames carry no audio at all. |
| Why does the dashboard show one resident when two are tracked? | `/status` collapses all tracks into one `sleep_state` and one `detected_person` (most recently updated sleeping track). LiveCamera renders one status panel. Backend also falls back to the first registered person for unknown IDs. |
| Why are daily reports wrong? | Only `COMPLETED` sessions count; sessions are assigned to the start date only (no midnight split); `awakeMinutes` is hard-coded as `1440 - sleepMinutes`; sub-minute demo sessions truncate to 0; the UI defaults to yesterday. |
| How many fixes so far? | 9 critical engineering fixes (Fix 1 - Fix 9), all resolved. 12 known issues are tracked, of which 2 are open, 4 are declared limitations, and the rest are fixed/expected. |
| How much is formally validated? | Weapon: P 0.925 / R 0.895 / mAP50 0.942. Shout: 0.979 validation accuracy (checkpoint). Face: 0.7735 similarity for one resident. Sleep/fall/fight: no labelled evaluation in the repo. 16 AI tests pass. |

---

## 1. System topology and runtime path

### 1.1 Services

| Service | Tech | Port | Responsibility |
|---|---|---|---|
| AI service | FastAPI + Ultralytics + InsightFace | 8000 | Video decode, detection, tracking, pose, face, sleep rules, safety models, event emission |
| Backend | Spring Boot + MongoDB | 8087 | Auth/RBAC, residents, cameras, sleep sessions, alerts, reports, push/email |
| Frontend | React + Vite + Tailwind + Recharts | 5173 | Dashboard, residents, live camera, reports, safety alerts |
| Database | MongoDB | 27017 | `sleepguardian` database |

Restart rule: Python changes require only the AI service restart. Java changes require the backend.
Frontend hot-reloads.

### 1.2 Per-frame pipeline

Entry point: `ai-service/app/services/camera_worker.py` -> `_process_frame()` (line 367).

1. **Weapon system** (`app/weapon/router.py` -> `WeaponEventSystem.process_frame`)
   - YOLO11n detect + ByteTrack on every frame.
   - Only `pistol` and `knife` become alerts (`PISTOL_DETECTED`, `KNIFE_DETECTED`).
2. **Person/bed detection + tracking** (`app/services/detector.py`)
   - `yolo11n.pt`, COCO classes `person` (0), `chair` (56), `bed` (59), ByteTrack (`bytetrack.yaml`).
3. **Person crop, face recognition** (every new track and every 15 frames)
   - InsightFace `buffalo_l`, cosine similarity against `data/embeddings.pkl`, threshold 0.50.
   - Identity is persisted per track; a turned/occluded face does not erase it.
4. **Pose estimation** on the person crop
   - MediaPipe is attempted first; it fails on Python 3.14, so `yolov8s-pose.pt` is used.
   - Shoulder/hip keypoints and confidences are extracted.
5. **Sleep rule engine update** (`app/services/sleep_detector.py`)
   - Per-track state machine: `AWAKE` -> `POSSIBLY_SLEEPING` -> `SLEEPING`.
6. **Movement score** per track, emitted as `movement` events.
7. **Stale track pruning** (`prune_stale_tracks`, max age 5 s).
8. **Overlay drawing** for the MJPEG stream.
9. **Threat checks**
   - `_check_fall_fight()` every 15 frames.
   - `_check_shout()` every 30 frames, only if audio was decoded.

### 1.3 Event flow

```
CameraWorker
  -> app.services.event_manager.EventManager.publish_event()
     -> local in-memory history (used by /status)
     -> HTTP POST http://127.0.0.1:8087/api/ai/events  (X-AI-Service-Key)
        -> backend EventProcessingService.processEvent()
           -> SLEEP_START / WAKE_UP -> SleepSessionService
           -> MOVEMENT -> movement_logs
           -> FALL / FIGHT / SHOUT / UNKNOWN_PERSON -> Alert
  -> _post_safety_alert()
     -> HTTP POST /api/v1/safety/events
        -> SafetyEventService (10 s per camera+type cooldown, email)
```

Important: sleep events use the AI `personId`; the backend resolves it via
`PersonRepository.findByAiPersonId()` or `findById()`. If the ID is missing/`Unknown` for a
sleep event, `EventProcessingService` falls back to `personRepository.findAll().get(0)`.

### 1.4 Effective throughput

Measured on this machine: 3-4 processed frames per second while running detector + pose + face +
weapon + fall/fight on CPU. A 30 fps source therefore plays roughly 7-10x slower than real time.
The state machine uses wall-clock time, so this slows the demo but does not break sleep timing.

---

## 2. Model inventory

| File | Architecture / task | Classes | Size | Trained here? | Used at runtime? |
|---|---|---|---|---|---|
| `ai-service/yolo11n.pt` | YOLO11n detection | 80 COCO classes (uses person, chair, bed) | 5.4 MB | No, COCO pretrained | Yes, person/bed detection + tracking |
| `ai-service/yolov8s-pose.pt` | YOLOv8s pose | 17 COCO keypoints | 22 MB | No, COCO-pose pretrained | Yes, pose fallback |
| `ai-service/sleep_yolo_training/models/best.pt` | YOLO11n-cls classification | `AWAKE`, `SLEEPING` | 3.0 MB | Yes (Colab) | No (implemented but unused) |
| `ai-service/sg_fall.pt` | YOLO pose classification | `fall`, `no_fall` | 51 MB | Yes (offline; training code not in repo) | Yes, every 15 frames |
| `ai-service/sg_fight.pt` | YOLO pose classification | `fight`, `no_fight` | 51 MB | Yes (offline; training code not in repo) | Yes, every 15 frames |
| `ai-service/sg_shout.pt` | Custom 3-conv CNN (state dict) | `no_shout`, `shout` | 2.4 MB | Yes (offline; training code not in repo) | Loaded, but unreachable (no audio) |
| `ai-service/weapon_detection/models/best.pt` | YOLO11n detection | `pistol`, `smartphone`, `knife`, `monedero`, `billete`, `tarjeta` | 5.2 MB | Yes | Yes, every frame |
| InsightFace `buffalo_l` | Face detect + 512-d embedding | n/a | downloaded | No | Yes, every 15 frames |
| MediaPipe Pose | Landmark regression | 33 landmarks | package | No | Attempted, unavailable on Python 3.14 |

Architecture note: `sg_fall.pt` and `sg_fight.pt` report `task="pose"` and `kpt_shape=[17, 3]`,
but expose two class names. They are pose backbones fine-tuned as binary posture classifiers,
not detect models. This matters: `model_testing/test_all_models.py` loads them with
`task="detect"`, which is why `fall_results.txt` shows zero boxes on a black frame. That artifact
is a diagnostic bug, not a runtime failure.

---

## 3. Model-by-model: criteria, training, accuracy

### 3.1 `yolo11n.pt` - person, chair, bed

- **Training**: COCO pretrained, zero-shot for this domain. No fine-tuning in the repo.
- **Detection criteria**: class `person` (0), `bed` (59), `chair` (56); confidence from config
  (`YOLO_CONFIDENCE_THRESHOLD`, default 0.35 in `test_all_models.py`; runtime uses settings).
- **Tracking**: ByteTrack with `bytetrack.yaml`, `persist=True`, so each person keeps a track ID.
- **Bed occupancy**: overlap ratio, not IoU:

```
overlap = area(person_box AND bed_box) / area(person_box)
bed_occupied = overlap >= 0.10
```

- **Accuracy**: not measured on this CCTV domain. COCO mAP is not representative of oblique,
  infrared, blanket-covered scenes.
- **Failure mode**: a bed that is only partly in frame, or a person whose box is much larger
  than the bed area, breaks the 10% rule.

### 3.2 `yolov8s-pose.pt` - spine angle

- **Training**: COCO-pose pretrained, zero-shot.
- **Criteria**: shoulder midpoint and hip midpoint, both from COCO keypoints 5/6 and 11/12.
- **Angle**:

```
dx = |shoulder_x - hip_x|
dy = |shoulder_y - hip_y|
theta = atan2(dy, dx) * 180 / pi
```

- **Visibility gate**: shoulder confidence > 0.5 AND hip confidence > 0.5 (hard-coded).
- **Interpretation**: `theta < 45 deg` = horizontal/lying; `theta >= 45 deg` = upright.
  Production target is 30 deg; demo uses 45 deg for tolerance.
- **Accuracy**: not measured. The model is a general pose model; under blankets the hips are
  often invisible. `Resident_asleep.mov` reports hip confidence 0.00, so posture is `unknown`.
- **Why YOLO-Pose instead of MediaPipe**: MediaPipe 0.10.35 on Python 3.14 no longer exposes
  `mp.solutions`, so the fallback is used (Fix 1).

### 3.3 `SleepRuleEngine` - the actual sleep detector

File: `ai-service/app/services/sleep_detector.py`

State machine:

| State | Meaning |
|---|---|
| `AWAKE` | Not on bed, or upright, or moving |
| `POSSIBLY_SLEEPING` | Sleep conditions met but duration not yet elapsed |
| `SLEEPING` | Conditions held for the required duration |

Sleep confirmation requires **all three**:

1. Bed overlap >= `SLEEP_OVERLAP_THRESHOLD` (0.10).
2. Spine angle < `SLEEP_POSTURE_ANGLE_THRESHOLD` (45 deg in `.env`; config default 30).
3. Normalized movement < `SLEEP_MOVEMENT_THRESHOLD` (0.08 body-heights/second).

for `SLEEP_DURATION_MINUTES` (0.1 = 6 s production/demo default). The live-camera worker then
overrides this for local video files to **15 s** and debounce **2 s**
(`camera_worker.py:239-240`). Note: `PROJECT_STUDENT_REPORT_AND_GUIDE.md` still says 4 s; the
code is 15 s.

Wake confirmation: upright posture, or overlap < 0.10, held for `SLEEP_DEBOUNCE_SECONDS`
(3 s default, 2 s for video files).

Movement metric (Fix 7):

- Hip midpoint per frame.
- Causal median filter, window 5, per axis (rejects pose jitter).
- Path length per second divided by the person crop height -> body-heights/second.
- Threshold 0.08 means "less than 8% of a body-height of drift per second".

Additional mechanics:

- `get_sleep_duration()` counts from sleep onset while `SLEEPING` or `POSSIBLY_SLEEPING`.
- `get_awake_duration()` is frozen at the `AWAKE -> POSSIBLY_SLEEPING` transition (Fix 9) and
  resumes if conditions break.
- `prune_stale_tracks(now, max_age=5 s)` removes tracks not updated recently (Fix 8).

Validation: `ai-service/tests/test_sleep_detector.py` (6 tests, all passing) covers confirmation,
wake, debounce, movement normalization, awake-duration freeze/resume, and stale pruning.
`SleepRuleEngine` has **no labelled accuracy metric**; it is a deterministic rule system.

### 3.4 `sleep_yolo_training/models/best.pt` - unused classifier

- **Architecture**: YOLO11n-cls.
- **Training**: Google Colab, Tesla T4, 35 epochs, `imgsz=224`, `batch=32`, `patience=10`, seed 42.
- **Data**: Roboflow "Awake or Sleep" multiclass (about 1,600 images) or packaged YOLO split
  (up to 2,080 merged images), 70/15/15 train/val/test.
- **Classes**: `AWAKE`, `SLEEPING`.
- **Intended use**: classify a person crop, with temporal smoothing over 5 frames
  (`SleepClassifier.classify_crop`).
- **Actual use**: none. `SleepClassifier` is never instantiated by `camera_worker.py` or
  `video_processor.py`.
- **Accuracy**: no `baseline_metrics.json` is present. Sanity check on two repo images:
  `sleep1.jpg` -> AWAKE 0.886, `test1.jpg` -> SLEEPING 0.989. This is not an accuracy claim.

Recommended for the viva: present it honestly as "an additional classifier that was trained and
evaluated offline, retained as a fusion candidate, but the deployed detector is rule-based".

### 3.5 `sg_fall.pt` - fall

- **Architecture**: YOLO pose backbone, 17 keypoints, binary posture head, 51 MB.
- **Classes**: `0 = fall`, `1 = no_fall`.
- **Training**: offline; no training script, dataset, epochs, or metrics in the repo. Weights only.
- **Runtime criteria** (`camera_worker.py:615-638`):
  - Every 15 processed frames.
  - Full frame, `conf=0.45`.
  - Any box with class 0 -> `_emit_fall_event()`.
  - `person_id` is the first non-Unknown track identity, not the track that actually fell.
  - No temporal confirmation, no per-track cooldown (backend applies a 10 s per camera+type
    cooldown), no bed/floor context.
- **Measured behaviour**:
  - `model_testing/fall.jpg` -> `fall` 0.84 (correct).
  - `model_testing/sleep1.jpg` -> `no_fall` 0.81 (correct).
  - `4.mp4` (person sleeping in bed), sampled every 15th frame like runtime: **20 of 77 frames
    flagged `fall` (26%)**, confidence 0.69-0.78. The fall box matched the person box exactly
    while the person was lying on the bed.
  - `overlap_fight.mov`: 4 of 40 sampled frames flagged `fall` late in the clip (0.46-0.49).
  - `Awake.mov`, `Go_to_sleep.mov`, `fast_go_to_sleep.mov`, `Resident_asleep.mov`: 0 fall.
- **Accuracy**: not formally measured. The 26% frame-level false-positive rate on one sleeping
  clip is the key evidence.

Root cause: the model has learned "horizontal body = fall". A resident sleeping in bed is
horizontal by definition, so the model and the sleep detector disagree. The report's description
("rapid vertical shift followed by prolonged horizontal position on the floor") describes an
intended heuristic that is **not implemented**; runtime is a single-frame classifier.

Practical fix (not yet applied):

1. Suppress fall when the same track is `SLEEPING`/`POSSIBLY_SLEEPING` and bed overlap >= 0.10.
2. Require 3 of 5 consecutive positive frames per track (temporal confirmation).
3. Run on the person crop, not the full frame, and associate the alert with that track.
4. Require the person box to be low in the frame / not overlapping the bed, or add a floor-zone
   polygon.
5. Keep the 10 s cooldown but make it per track and per event.

### 3.6 `sg_fight.pt` - fight

- **Architecture**: YOLO pose backbone, 17 keypoints, binary posture head, 51 MB.
- **Classes**: `0 = fight`, `1 = no_fight`.
- **Training**: offline; no artifacts.
- **Runtime criteria**: every 15 frames, full frame, `conf=0.45`, class 0 -> alert, first track
  identity used for attribution, no temporal confirmation.
- **Measured behaviour at `conf=0.45` (runtime cadence, every 15th frame)**:
  - `2_people.mov` (671 frames): **4 positive fight hits** - frames 120 (0.64), 300 (0.85),
    375 (0.60), 645 (0.52).
  - `overlap_fight.mov` (589 frames): **0 positive fights**. At `conf=0.01`, the maximum class-0
    score was 0.000 - the model emitted only `no_fight` boxes (up to 0.96).
  - `4.mp4`: one class-0 frame at 0.142, far below the 0.45 runtime threshold, so no alert.
  - `model_testing/sleep1.jpg` -> `no_fight` 0.74; `fall.jpg` -> `no_fight` 0.64.
- **Accuracy**: not formally measured. One of the two supplied fight clips produces clear true
  positives; the other produces none, so the component is scene-dependent.

Likely causes for the `overlap_fight.mov` miss:

1. Domain shift: the training data is not this camera angle, distance, lighting, or bed scene.
2. The clip may show close contact/overlap rather than a fight the model recognises.
3. Whole-frame inference with two overlapping bodies; a person-pair crop is more appropriate.
4. Single-frame decision; fights are temporal. A 3-of-5 or 5-of-8 confirmation is standard.
5. The model may have collapsed toward the majority class (`no_fight`) on hard negatives.

Practical fix: log both class probabilities per frame, evaluate on a labelled fight clip from the
same camera, then use person-pair crops plus temporal confirmation and a motion/velocity feature.

### 3.7 `sg_shout.pt` - shout

- **Architecture** (verified from the checkpoint): 3 conv blocks (1->32, 32->64, 64->128),
  adaptive average pool to 4x4, FC 2048->256->64->2, dropout 0.5.
- **Training** (from checkpoint config):
  - 22,050 Hz, 3.0 s windows, 128 mel bands, 40 MFCCs, `n_fft=2048`, `hop_length=512`,
    fixed length 130 frames.
  - 60 epochs, batch 16, lr 1e-3, weight decay 1e-3, patience 15, seed 42, CUDA.
  - Labels: `no_shout = 0`, `shout = 1`.
  - **Validation accuracy: 0.97899** (checkpoint `val_acc`).
- **Runtime criteria** (`camera_worker.py:656-707`):
  - Every 30 frames.
  - Build a 3 s window from `audio_data` at `frame_time = frames_processed / fps`.
  - Mel spectrogram -> power to dB (`ref=np.max`) -> crop/pad to 130 -> softmax.
  - Fire if `P(shout) > 0.70`.
- **Why it never fires**:
  1. **No audio decoder installed.** `av` is listed in `requirements.txt` but is absent from
     `ai-service/venv`; `ffmpeg`/`ffprobe` are also absent. `load_audio_with_av()` raises
     `ModuleNotFoundError` internally and returns `None`, so `_check_shout()` returns at the
     first guard for every video.
  2. **Live sources have no audio path.** OpenCV `VideoCapture` decodes video frames only. A phone
     IP-webcam or RTSP stream never populates `audio_data`.
  3. **Time-base bug even with audio.** `frames_processed / fps` uses the *processing* FPS
     (3-4), not the native video time. Because processing is 7-10x slower than the source, the
     audio cursor runs 7-10x ahead of the displayed video. `frames_processed` is monotonic across
     loop restarts while `audio_data` is a fixed array, so after one pass
     `end_sample > len(audio_data)` and checks stop permanently.
  4. **Possible preprocessing mismatch.** Training normalization is not in the repo; inference
     uses per-window `ref=np.max`. If training used global mean/std or a different dB reference,
     the 0.979 validation accuracy will not transfer.
- **Note on `models_info.txt`**: it says `Failed to load sg_shout: 'model'`. That came from a
  diagnostic that treated the checkpoint as a YOLO model. The state dict loads correctly into the
  custom CNN (`test_shout.py` succeeds).

Practical fix: `pip install av` (or ffmpeg), sample audio by native video time
(`CAP_PROP_POS_MSEC` or frame index / native FPS), add an RTSP/ffmpeg audio ingest for live
cameras, and add a 3-of-5 temporal confirmation plus cooldown.

### 3.8 Weapon detection - `weapon_detection/models/best.pt`

- **Architecture**: YOLO11n detection, 6 classes, 640x640.
- **Training**: 50 epochs (best 47), batch 16, SGD, about 12 h 45 min, CPU/Colab.
- **Data**: Kaggle open weapon dataset.
  - Train 5,002 images / 5,859 annotations, val 450, test 407 (held out).
  - Distribution: knife 38.9%, pistol 25.8%, smartphone 12.2%, purse 10.3%, bill 8.1%, card 4.8%.
- **Criteria**: only `pistol` and `knife` raise alerts. Temporal tracker:
  `confidence_threshold=0.20`, `confirmation_frames=1`, `max_missing=2`,
  `alert_cooldown=5 s`. Backend adds a 10 s per camera+type cooldown.
- **Accuracy (artifact, validation split of 450 images)**:

| Metric | Overall | Pistol | Knife | Smartphone | Purse | Bill | Card |
|---|---|---|---|---|---|---|---|
| Precision | 0.925 | 0.94 | 0.91 | 0.89 | 0.95 | 0.96 | 0.90 |
| Recall | 0.895 | 0.91 | 0.87 | 0.85 | 0.93 | 0.94 | 0.88 |
| mAP@50 | 0.942 | 0.95 | 0.92 | 0.88 | 0.96 | 0.97 | 0.91 |
| mAP@50-95 | 0.735 | 0.74 | 0.70 | 0.65 | 0.78 | 0.81 | 0.71 |

- **Known confusion**: flat phone vs pistol (18 cases), pen/long object vs knife (7),
  thick phone side profile vs knife (5).
- **Static-image status**: the code path now uses fallback track IDs when ByteTrack returns no ID,
  confirmation 1 frame, and conf 0.25 (Fix 6). Re-verification is still listed as an open item.

### 3.9 Face recognition - InsightFace `buffalo_l`

- Detection `det_10g.onnx`, alignment `2d106det.onnx`, embedding `w600k_r50.onnx`.
- 512-d embedding, cosine similarity, threshold 0.50.
- Recognition every 15 frames or on a new track.
- Identity persistence: a failed check keeps the last confirmed ID for that track.
- Continuity link: if only one person is in the scene and an unidentified track appears, it is
  linked to the last confirmed resident.
- Measured: resident `RES-KFZ6TV` matched at similarity 0.7735 (well above 0.50).
- Unknown-person alert is emitted once per track (`emitted_unknown_tracks`), not every 15 frames.
- Accuracy: no TAR/FAR evaluation. Not measured.

---

## 4. Accuracy and test status

### 4.1 Metrics that exist

| Component | Metric | Value | Source | Independent? |
|---|---|---|---|---|
| Weapon | Precision / Recall / mAP50 / mAP50-95 | 0.925 / 0.895 / 0.942 / 0.735 | `weapon_detection/results/validation/validation_metrics.json` | Validation split, not test split |
| Shout | Validation accuracy | 0.979 | `sg_shout.pt` checkpoint (`val_acc`) | Training-time validation |
| Face | Similarity for one resident | 0.7735 vs 0.50 threshold | Report / logs | Single sample |
| Sleep rule engine | Unit tests | 6/6 passing | `tests/test_sleep_detector.py` | Yes |
| AI API | Unit/integration tests | 16/16 passing | `pytest ai-service/tests` run on 23 Oct 2026 | Yes |
| Fall | Frame-level false positives | 20/77 (26%) on `4.mp4` | Measured this review | Empirical, not a labelled benchmark |
| Fight | Positive detections | 4 on `2_people.mov` (up to 0.85); 0 on `overlap_fight.mov` | Measured this review | Empirical |
| Sleep classifier | Top-1 | No metrics file | n/a | Not evaluated |
| Person/bed detector | mAP | Not measured | COCO pretrained | n/a |
| Pose | Angle error | Not measured | COCO-pose pretrained | n/a |

### 4.2 Tests present in the repository

| Area | File | Tests | Status |
|---|---|---|---|
| Sleep rules | `ai-service/tests/test_sleep_detector.py` | 6 | Pass |
| AI API/worker | `ai-service/tests/test_api_endpoints.py` | 10 | Pass |
| Backend auth | `AuthIntegrationTests.java` | 12 | Present, not run here |
| Backend registration | `AuthRegistrationIntegrationTests.java` | 1 | Present |
| Backend AI events | `AiIntegrationTests.java` | 12 | Present |
| Backend daily reports | `DailyReportIntegrationTests.java` | 8 | Present |
| Backend monthly reports | `MonthlyReportIntegrationTests.java` | 8 | Present |
| Backend persons | `PersonIntegrationTests.java` | 16 | Present |
| Backend sleep sessions | `SleepSessionIntegrationTests.java` | 14 | Present |
| Weapon tracker | `weapon_detection/scripts/test_temporal_tracker.py` | 1 script | Present |
| Frontend | none | 0 | Missing |

Total: 16 AI tests pass; 71 backend `@Test` methods exist (not executed in this review).

### 4.3 Metrics still missing, and how to produce them

| Missing metric | Recommended method |
|---|---|
| Sleep state accuracy (rule engine) | Label 60-120 clips (AWAKE / SLEEPING with timestamps). Report frame-level accuracy, precision/recall/F1, and event-level sleep-onset latency and false wake-ups per night. |
| Sleep classifier top-1 | Run `06_evaluate.py` on the held-out `test` split; report top-1, per-class precision/recall/F1, confusion matrix. |
| Fall precision/recall | 60+ fall and 60+ non-fall clips from the deployment camera; report frame-level P/R/F1 and false alarms per hour. |
| Fight precision/recall | Same, with at least 30 positive clips; report P/R/F1 and event-level detection latency. |
| Shout precision/recall | Label 1-3 s windows from real room audio; report accuracy, P/R/F1, and false alarms per hour. |
| Face recognition TAR/FAR | Multiple residents, angles, lighting, occlusion; report TAR@FAR=1% and threshold sweep. |
| End-to-end latency / FPS | Measure per-stage timings on the target hardware; report p50/p95. |
| Report correctness | Integration tests for midnight-spanning sessions, in-progress sessions, empty days, and sub-minute sessions. |

For the viva, do not claim a single overall accuracy. State per-component numbers and explicitly
say which ones are training-time validation and which are independent.

---

## 5. Why fall misclassifies a sleeping person

Evidence (measured):

- `4.mp4` is a resident lying in bed. Sampling every 15th frame (same cadence as runtime) at
  `conf=0.45` produced 20 fall detections out of 77 samples.
- The fall box coordinates matched the person box, not the bed:
  frame 0 fall box `[79, 205, 686, 336]`, person box `[107, 220, 680, 325]`.
- Later, when the person sat up, the same model returned `no_fall` at 0.89-0.92.
- This is a posture classifier behaving exactly as trained: horizontal body -> `fall`.

Why the runtime makes it worse:

1. No sleep-state gate. The fall check runs regardless of `SLEEPING`.
2. No bed/floor context. Lying on a bed is treated the same as lying on the floor.
3. Single-frame decision. One positive frame is enough.
4. Full-frame inference. The model may see a bed, blankets, and a horizontal person.
5. Wrong identity attribution: `track_people[0]`, not the track that triggered the box.
6. Repeated alerts: every 15 frames (~4 s), backend cooldown 10 s -> one alert roughly every
   10 s for as long as the resident lies in bed; each alert also sends email.

The 10 s cooldown does not fix correctness; it only rate-limits the false alarms.

Recommended patch order:

1. Skip fall evaluation for a track when its state is `SLEEPING` or `POSSIBLY_SLEEPING` and
   bed overlap >= 0.10.
2. Require 3 of 5 consecutive frames with class 0 confidence >= 0.45 for that track.
3. Use the person crop and associate the event with the triggering track ID.
4. Add a floor-zone check (person box low in frame / outside bed box).
5. Add a per-track cooldown and make the email optional for repeated fall events.

---

## 6. Why fight does not fire

Evidence (measured, runtime cadence: every 15th frame, `conf=0.45`):

- `2_people.mov` (671 frames): 4 fight hits - frame 120 at 0.64, frame 300 at 0.85, frame 375 at
  0.60, frame 645 at 0.52. The model can detect a fight in this clip.
- `overlap_fight.mov` (589 frames): 0 hits. At `conf=0.01` the maximum class-0 score was 0.000;
  only `no_fight` boxes were emitted (up to 0.96).
- `4.mp4` (sleeping): one class-0 frame at 0.142, below the 0.45 threshold, so no alert.

Conclusion: fight is scene-dependent, not simply broken. The same model works on one clip and
fails completely on another. Do not claim it is fixed; report the per-clip result.

Likely causes for the miss:

1. Domain shift: the training data is not this camera angle, distance, lighting, or bed scene.
2. The clip may show close contact/overlap rather than a fight the model recognises.
3. Whole-frame inference with two overlapping bodies; a person-pair crop is more appropriate.
4. Single-frame decision; fight is a temporal action.
5. The model may have collapsed toward the majority class (`no_fight`) on hard negatives.

Diagnostics to run before changing code:

```python
# print both class probabilities per sampled frame
r = model(frame, conf=0.01, verbose=False)[0]
for b in r.boxes:
    print(int(b.cls[0]), float(b.conf[0]), [float(x) for x in b.xyxy[0]])
```

Then evaluate on clips from the actual camera and report event-level precision/recall. Do not
describe fight as "working" until at least one true positive is demonstrated.

---

## 7. Why shout does not fire

Chain of failure:

1. `load_audio_with_av()` imports `av` inside a `try`. `av` is not installed in the venv
   (`pip show av` -> nothing; no `ffmpeg`/`ffprobe` on the machine). The exception is swallowed
   and the function returns `None`.
2. `self.audio_data` stays `None`, so `_check_shout()` returns at its first guard.
3. Even with `av`, only local files are decoded. Live IP-webcam/RTSP frames arrive through
   OpenCV, which has no audio track. There is no microphone capture path.
4. If audio were present, the window lookup uses processing FPS, not native video time, so the
   audio cursor runs ahead of the video. When the video loops, `frames_processed` keeps
   increasing while the audio array does not, so checks stop after one pass.
5. If training used a different spectrogram normalization, inference probabilities will be
   miscalibrated.

The model itself is real and its checkpoint reports 0.979 validation accuracy. The defect is the
audio plumbing, not the CNN.

Minimum fix:

```bash
cd ai-service && source venv/bin/activate
pip install av
python -c "import av; print(av.__version__)"
```

Then:

- Sample by native time: `t = cap.get(cv2.CAP_PROP_POS_MSEC) / 1000.0`,
  `start = int((t - 1.5) * 22050)`.
- Add an RTSP/ffmpeg audio ingest for live cameras (separate audio thread).
- Add 3-of-5 confirmation and a cooldown.
- Verify `P(shout)` on a known shout clip and on silence/noise.

---

## 8. Multi-resident limitation

What works:

- ByteTrack assigns separate track IDs.
- `SleepRuleEngine` keeps per-track state, timers, and movement histories.
- Sleep-start/wake-up events carry the per-track `personId`.
- The backend can therefore create one session per registered resident.

What does not work:

1. `/api/v1/live-camera/status` returns a single object:
   `sleep_state`, `sleep_duration`, `awake_duration`, `detected_person`, `detected_person_id`.
   It chooses the most recently updated sleeping track, else the most recent awake track.
2. `LiveCamera.jsx` renders one status panel from that single object.
3. `Dashboard` builds resident cards from registered persons and their sessions, not from live
   tracks. Two tracked people do not automatically become two dashboard cards.
4. `EventProcessingService` falls back to `personRepository.findAll().get(0)` when a sleep or
   wake event has no resolvable person. An unregistered second resident's session can therefore
   be attached to the first registered resident.
5. Fall/fight/shout alerts attribute to `track_people[0]` (first identity in the dict), not the
   person whose box triggered the model.
6. Unknown tracks have no person record, so their events cannot create sessions or cards.

Fix design:

- Change `/status` to return `persons: [{trackId, personId, name, state, sleepDuration,
  awakeDuration, lastUpdate}]` plus a top-level summary for backward compatibility.
- Render one card per entry in `LiveCamera.jsx`.
- Include `trackId` in every AI event and use it to bind alerts to the correct track.
- Remove the "first person" fallback; instead keep an `unknown` queue and require manual
  assignment, or create a provisional person record.
- Add a track-to-person mapping table for the demo (e.g. Track 1 -> RES-A, Track 2 -> RES-B).

---

## 9. Why daily/monthly reports are inaccurate

Code: `backend/src/main/java/com/sleepguardian/service/DailyReportService.java`,
`MonthlyReportService.java`, `dto/DailyReportResponse.java`, `dto/MonthlyReportResponse.java`.

Issues:

1. **Only `COMPLETED` sessions count.** An in-progress night shows 0 sleep minutes.
2. **No midnight split.** A session is assigned to the date of `sleepStart` only. A 22:00-06:00
   sleep appears entirely on the first day; the second day looks empty.
3. **Awake minutes are fabricated as `1440 - sleepMinutes`.** An empty day therefore shows
   24 h awake. This is in `DailyReportResponse.getAwakeMinutes()` and
   `MonthlyReportResponse.getAverageAwakeMinutes()`.
4. **Sub-minute truncation.** `Duration.toMinutes()` floors to 0 for a 30 s demo session, so the
   report says 0 minutes and 0% efficiency even though data exists.
5. **Time in bed vs time asleep.** `timeInBed` is last wake minus first start across sessions,
   including awake gaps. Efficiency is `timeAsleep / timeInBed`, which is correct in principle
   but unstable with one short session.
6. **Movement average** aggregates `movement_logs` by session IDs or by timestamp within the
   day. If no movement events were emitted, it is 0.
7. **Monthly averages skip days with 0 duration** (`durationMinutes > 0` filter), while other
   averages use all reports, so the denominators differ.
8. **Scheduler only runs at 01:00** for "yesterday". If the service was down, no report exists
   until someone presses Generate.
9. **UI defaults.** `Reports.jsx` defaults the report date to yesterday and the month to August
   2026 (`useState(8)`), so a demo in another month looks empty or wrong.
10. **Timezone.** All date bucketing uses `Asia/Kolkata`; a UTC timestamp near midnight can land
    on the wrong day if the configured zone is changed.

Fix design:

- Compute a live/partial session in addition to completed sessions.
- Split sessions at local midnight and attribute minutes to each day.
- Set `awakeMinutes = timeInBedMinutes - timeAsleepMinutes` for the selected day, or add explicit
  `noData` when there are no sessions.
- Round to seconds or use `durationSeconds` in reports.
- Use the current month/year as the UI default.
- Add a "No data for this day" empty state instead of 24 h awake.
- Add integration tests for midnight span, in-progress session, empty day, and 30 s session.

---

## 10. Caretaker dashboard gaps

Present:

- Total residents, sleeping now, awake now, active cameras.
- Weekly sleep average chart (built from sessions, not daily reports).
- Recent events feed.
- Resident status cards.
- Reports page with individual and facility scope, daily and monthly, CSV export.
- Safety alerts page with RESOLVED action.
- Residents and cameras management.

Missing / incomplete for a caretaker role:

1. No caretaker-specific "my residents" view or assignment filter (RBAC exists, but the dashboard
   shows the same layout for ADMIN and CARETAKER).
2. No live per-resident telemetry for more than one person at a time.
3. No shift handover, care notes, task list, or escalation workflow.
4. No alert acknowledgement with assignee/comment, only RESOLVED.
5. No camera health panel (offline/reconnecting/error history).
6. No trend comparison beyond the 7-day average; monthly trend is a single IMPROVING/DECLINING
   label.
7. No notification preferences or quiet hours.
8. No audit trail of who resolved which alert.
9. Dashboard weekly chart uses raw sessions and can double-count a midnight-spanning session.
10. No loading/empty distinction for "no data" vs "0 minutes".

---

## 11. Project structure

```
sleep-guardian/
├── ai-service/
│   ├── app/
│   │   ├── api/                 routes_health, routes_live, routes_video, routes_face
│   │   ├── core/                config, logging
│   │   ├── schemas/             events, detections
│   │   ├── services/
│   │   │   ├── camera_worker.py       live pipeline, threat models, audio
│   │   │   ├── video_processor.py     uploaded-video batch pipeline
│   │   │   ├── detector.py            YOLO11n + ByteTrack
│   │   │   ├── pose_estimator.py      MediaPipe -> YOLOv8-pose fallback
│   │   │   ├── sleep_detector.py      SleepRuleEngine
│   │   │   ├── sleep_classifier.py    YOLO11n-cls wrapper (unused)
│   │   │   ├── face_recognizer.py     InsightFace
│   │   │   ├── name_resolver.py       AI ID -> display name
│   │   │   └── event_manager.py       in-memory history + backend forward
│   │   └── weapon/              detector, tracker, event_manager, router, schemas
│   ├── tests/                   16 tests
│   ├── sleep_yolo_training/     Colab notebook, train script, config, best.pt
│   ├── weapon_detection/        training/test scripts, configs, validation artifacts
│   ├── model_testing/           sample images and test_all_models.py
│   ├── videos/                  demo clips
│   ├── data/embeddings.pkl      face embeddings
│   └── requirements.txt
├── backend/
│   └── src/main/java/com/sleepguardian/
│       ├── controller/          REST endpoints
│       ├── service/             business logic (reports, sessions, safety, email)
│       ├── event/               AiEvent ingestion and processing
│       ├── entity/              MongoDB documents
│       ├── repository/          Spring Data Mongo
│       ├── security/            JWT + RBAC
│       └── scheduler/           daily report at 01:00
├── frontend/
│   └── src/
│       ├── pages/               Dashboard, LiveCamera, Residents, Reports, SafetyAlerts
│       ├── components/          dashboard, reports, residents, layout
│       ├── hooks/               useDashboard, useResidents, useAuth
│       ├── api/                 axios wrappers
│       └── utils/               status, duration, date, csv
├── PROJECT_STUDENT_REPORT_AND_GUIDE.md
├── PROJECT_VIVA_DEEP_DIVE.md
└── start_all.sh
```

---

## 12. Features

1. Real-time person detection and ByteTrack tracking from video files, webcam, or IP/RTSP stream.
2. Face recognition and resident binding with persistence across occlusion.
3. Bed occupancy detection via person/bed overlap.
4. Sleep/wake detection via overlap + spine angle + normalized stillness.
5. Live and historical sleep/awake durations.
6. Sleep sessions, interruptions, movement logs.
7. Daily and monthly reports with sleep efficiency, bedtime/wake time, trend, CSV export.
8. Safety alerts: fall, fight, shout, weapon, unknown person.
9. Weapon detection with temporal confirmation and cooldown.
10. Email notifications for safety events.
11. JWT auth with ADMIN and CARETAKER roles.
12. Dashboard with counts, weekly chart, recent events, resident cards.
13. MJPEG live stream with overlays.
14. Uploaded-video batch processing.
15. Configurable thresholds through `.env`.

---

## 13. Challenges faced (technical narrative for the viva)

### 13.1 Camera angle

- Ceiling or high oblique mounting compresses the body. Shoulders and hips overlap in the image,
  so the spine angle is noisy.
- A side or 45-degree view at bed height is best. At 3-6 m, a wide-angle camera makes the person
  only a few hundred pixels tall.
- Mitigation: normalize movement by crop height (Fix 7); use confidence gates; recommend a
  side-mounted camera for the demo.

### 13.2 Bedsheet / blanket occlusion

- The hip keypoints are the first to disappear under a blanket.
- The visibility gate requires both shoulders and hips > 0.5, so posture becomes `unknown`.
- `Resident_asleep.mov` fails for exactly this reason: hip confidence 0.00.
- The engine then retains the previous state, which is why a sleeping resident can stay
  `SLEEPING` even after shifting.
- Mitigation options: infer the spine from shoulders + ankles, use a person-crop classifier
  (the unused sleep model), or lower the hip requirement with a fallback to the bounding-box
  aspect ratio.

### 13.3 Facing away / dark / infrared

- InsightFace cannot match a turned or covered face. The track is briefly `Unknown`.
- Continuity linking keeps the last confirmed identity, and unknown-person is emitted only once
  per track.
- In near-darkness, face embeddings degrade; the demo should use IR illumination or a lit room.

### 13.4 Two residents

- Tracking separates them, but the status API and UI collapse to one. See Section 8.
- Fall/fight/shout use the first identity for attribution.

### 13.5 Processing speed

- 3-4 fps on CPU, so 30 fps video plays 7-10x slower. This is a demo limitation, not a logic
  error. Fix with frame skipping, lower resolution, ONNX/OpenVINO, or GPU.

### 13.6 Audio

- No `av`, no `ffmpeg`, and no microphone/RTSP audio path. Shout is unreachable.

### 13.7 Python 3.14 and MediaPipe

- `mediapipe==0.10.35` does not expose `mp.solutions`. Fix 1 added a YOLOv8-pose fallback.

### 13.8 Data scarcity

- No public dataset of nighttime CCTV sleep with bed occupancy labels. The sleep classifier was
  trained on a Roboflow awake/asleep dataset, not on this camera. Fall/fight training artifacts
  are not in the repo.
- Consequence: no defensible accuracy number for the sleep/fall/fight components yet.

### 13.9 Report time semantics

- Midnight-spanning sessions, timezone bucketing, and in-progress sessions are the hard parts of
  sleep reporting. The current implementation handles only the simplest case.

### 13.10 Alert storms

- Fall false positives every 10 s while sleeping, each triggering an email. Needs gating and
  per-track cooldown.

---

## 14. Fixes applied (1-9)

| # | Problem | Fix | Status |
|---|---|---|---|
| 1 | MediaPipe `solutions` missing on Python 3.14 | YOLOv8-pose fallback with confidence gating | Resolved |
| 2 | Java Mail dependency failure | Dependency resolution in backend build | Resolved |
| 3 | Cross-platform process orchestration | `start_all.sh` / platform-aware startup | Resolved |
| 4 | False shout simulation on silent video | Removed simulated shout fallback; only real audio can fire | Resolved |
| 5 | Sleep duration not adaptive | Configurable duration/debounce per source | Resolved |
| 6 | Weapon static-image bug | Fallback track IDs, confirmation 1, lower conf threshold | Fix in code; re-verify open |
| 7 | Sleep never triggered: movement metric unusable | Causal median filter + crop-height normalization (body-heights/s) | Resolved |
| 8 | Sleep timer inflated by ghost tracks | `prune_stale_tracks` (5 s) + recent-track filter in `/status` | Resolved |
| 9 | Awake time reset to 0 at sleep onset | Snapshot on `AWAKE -> POSSIBLY_SLEEPING`, freeze/resume | Resolved |

Known issues after the fixes: 12 tracked. Open: reports (item 1), weapon re-verification (item 2).
Limitations: slow playback (10), hip visibility (12), unknown-person on occlusion (7).
The rest are fixed or expected.

---

## 15. Future scope

1. **Fall**: bed/sleep gating, floor-zone polygon, 3-of-5 temporal confirmation, per-track
   attribution, fall-vs-sleep training data.
2. **Fight**: person-pair crops, temporal action recognition, pose velocity features, evaluation
   on deployment-camera clips.
3. **Shout**: install `av`/ffmpeg, native-time sampling, RTSP audio ingest, calibration,
   temporal confirmation.
4. **Sleep**: fuse the rule engine with the trained YOLO11n-cls classifier and a temporal model
   (LSTM/Transformer over pose sequences).
5. **Multi-resident**: per-track status array, per-track alert attribution, track-to-person
   mapping, unknown-resident provisional records.
6. **Reports**: midnight splitting, live partial sessions, explicit no-data state, second-level
   precision, timezone-safe bucketing, tests.
7. **Performance**: frame skipping, 640 -> 416 downscale, ONNX/OpenVINO/TensorRT, GPU, separate
   threads per model, p50/p95 latency budget.
8. **Tracking**: BoT-SORT or ReID to reduce ID switches across occlusion, especially with two
   residents.
9. **Evaluation**: build a labelled clip set per camera; add precision/recall/F1 and false alarms
   per hour; wire into CI.
10. **Privacy and safety**: on-prem processing, store embeddings not raw faces, retention policy,
    consent, alert audit trail, human-in-the-loop confirmation.
11. **Clinical**: sleep efficiency trend, night-to-night variability, apnea/restlessness
    indicators (with appropriate disclaimers).
12. **Deployment**: containerize, health checks, model versioning, camera discovery, RTSP
    reconnect hardening.

---

## 16. How to use the AI camera (demo guide)

### 16.1 Modes

The Live Camera page supports:

1. **IP / stream URL** (default `http://192.168.1.105:8080/video` - Android "IP Webcam" app).
   Also accepts `rtsp://...` and a numeric webcam index such as `0`.
2. **Local/uploaded video** - choose an available file or upload `.mp4/.mov/.avi/.mkv`.

### 16.2 Flow

1. Start the AI service (port 8000) and backend (8087).
2. Open `http://localhost:5173` -> Live Camera.
3. Select the mode, enter the URL or choose the file, click **Start Live Screening**.
4. MJPEG video: `GET http://127.0.0.1:8000/api/v1/live-camera/stream?camera_id=android`.
5. Status polled every 2-3.5 s:
   `GET http://127.0.0.1:8000/api/v1/live-camera/status?camera_id=android`.
6. Click **Stop** to end the worker.

### 16.3 Recommended capture setup

| Item | Recommendation |
|---|---|
| Camera | Phone IP webcam or USB webcam, 720p or 1080p |
| Position | Side or 45-degree view, 2-3 m from the bed, at bed height |
| Framing | Full body including hips and feet; the whole bed visible |
| Lighting | IR/night mode or a dim but even light |
| Occlusion | Keep the blanket below the hips for the demo |
| People | One resident per bed for the sleep demo; two for the multi-person demo |
| Audio | Not available for live streams; use a local video with audio to test shout |
| Network | Same Wi-Fi/LAN; use the Mac's LAN IP, not `localhost`, from the phone |

### 16.4 Notes

- The default URL is an example; replace it with the IP shown by the phone app.
- For a laptop webcam, use `0`.
- Live streams have no audio, so shout cannot fire.
- If the video plays slowly, that is the CPU inference limit, not a stream problem.

---

## 17. Likely viva questions and answers

**Q: Which model detects sleep?**
A: No single model. The deployed detector is a rule engine: YOLO11n for person/bed overlap,
YOLOv8-pose for spine angle, and a normalized movement score. A YOLO11n classifier was trained
but is not integrated.

**Q: Why not use eye closure (EAR)?**
A: Ambient CCTV is 3-6 m away, the eye is a few pixels, blankets and pillows occlude the face,
and IR washes out pupil reflections. Sleep onset is defined by horizontal posture, bed entry,
and sustained stillness.

**Q: Why 45 degrees?**
A: It is a demo-tolerant threshold between horizontal repose and upright sitting. Production
physiology uses about 30 degrees. It is configurable.

**Q: Why 10% overlap?**
A: A person on a bed may be only partly inside the bed box due to perspective and blanket edges.
Ten percent distinguishes "on the bed" from "walking past" while tolerating partial framing.

**Q: Why 0.08 body-heights per second?**
A: It is scale-invariant. Eight percent of a body height per second is small drift (breathing,
small shifts), not a posture change. Median smoothing removes pose jitter.

**Q: Why does the timer use wall-clock time?**
A: Because the pipeline runs slower than real time. Wall-clock time keeps sleep duration
physically meaningful. The trade-off is that 1 minute of processed video may represent 7-10
minutes of playback.

**Q: How do you know it is accurate?**
A: Weapon: P 0.925 / R 0.895 / mAP50 0.942. Shout: 0.979 validation accuracy. Face: 0.7735
similarity for one resident. Sleep/fall/fight: rule-level tests pass, but there is no labelled
CCTV benchmark yet; the measured fall false-positive rate is 26% on one sleeping clip, which is
why fall gating is the next fix. Do not claim an overall accuracy.

**Q: What happens with two residents?**
A: Tracking and per-track sleep state work, but the status API, Live Camera UI, and unknown-ID
fallback collapse to one resident. That is a known limitation with a defined fix.

**Q: Why is shout not working?**
A: No audio decoder installed (`av` missing, no ffmpeg), no audio path for live streams, and a
time-base bug. The CNN is valid; the plumbing is absent.

**Q: Why is fall firing while the resident sleeps?**
A: The fall model is a posture classifier and a horizontal body in bed looks like a fall. It runs
on the whole frame every 15 frames with no sleep/bed gate and no temporal confirmation.

**Q: What about privacy?**
A: Processing is on-premises, only face embeddings are stored, and alerts are advisory. Raw
frames are not sent to the cloud. A real deployment needs consent and retention policies.

**Q: What would you do with more time?**
A: Gate fall by bed/sleep state, fix audio, add temporal confirmation, expose multi-resident
status, correct report date math, and build a labelled evaluation set with precision/recall/F1
and false alarms per hour.

---

## 18. Verification commands used in this review

```bash
# Model metadata
cd ai-service && source venv/bin/activate
YOLO_CONFIG_DIR=/tmp/Ultralytics MPLCONFIGDIR=/tmp/matplotlib python - <<'PY'
from ultralytics import YOLO
for p in ["sg_fall.pt","sg_fight.pt","weapon_detection/models/best.pt","yolo11n.pt"]:
    m = YOLO(p)
    print(p, m.task, m.names)
PY

# Fall false positives on a sleeping clip (every 15th frame, conf 0.45)
python /tmp/falltest.py

# Fight confidence sweep (every 10th frame, conf 0.10)
python /tmp/fighttest.py

# Shout checkpoint loads and reports val_acc
python test_shout.py

# AI tests
python -m pytest tests -q
```

Note: `/tmp` paths above refer to the temporary review scripts created during this session.
The important commands are the model-metadata check, the fall/fight sweeps, and `pytest`.

# SleepGuardian AI — Architecture & Design

## November Architecture Addendum

Reviewed main `3114fbb` and cloud-architecture `3662388` on 2026-11-19. In addition to the three application services below, main includes an Android React/Vite/Capacitor client, backend mobile device/FCM services, client push/local notifications and alarm handling, plus English/Marathi/Hindi resources. Firebase delivery is an external integration; its existence in code is not evidence of receipt on a real device.

The cloud branch adds Dockerfiles/Compose, Nginx routing, a backend production profile and health endpoint, configurable frontend/service URLs and deployment documentation. These changes are branch-specific, not merged into main or verified as deployed. See [Cloud Architecture & Readiness](CLOUD_ARCHITECTURE.md) and [Implementation Audit](IMPLEMENTATION_AUDIT_2026_11_19.md). The diagram below is the original local-service view, not evidence of a cloud installation.

> **Confluence page:** Architecture & Design  
> **Last reviewed:** 2026-10-26 | **Jira:** [SG project](https://megaproject-sleepguardian.atlassian.net/browse/SG)

---

## 1. System Overview

SleepGuardian AI is a prototype composed of three application services and MongoDB. The AI service processes camera frames and publishes events to the Spring Boot API; the React frontend calls backend APIs.

---

## 2. Service Topology

| Service | Technology | Port | Responsibility |
|---|---|---|---|
| **Frontend UI** | React 19 + Vite + Tailwind | 5173 | Caretaker dashboard, live view, reports |
| **Backend API** | Spring Boot 3.3.2 + Java 17 | 8087 | Auth, RBAC, residents, sleep sessions, alerts, reports |
| **AI Microservice** | FastAPI + Python 3.11 | 8000 | CV pipeline, face recognition, sleep rule engine, safety models |
| **Database** | MongoDB | 27017 | `sleepguardian` database, all persistent data |

---

## 3. High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                   VIDEO & AUDIO INGESTION                │
│  CCTV / RTSP  │  Local MP4/MOV  │  Mobile IP Webcam     │
└──────────────────────────┬──────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────┐
│               AI MICROSERVICE (Port 8000)                │
│                                                          │
│  YOLOv11 Detection ──► ByteTrack ──► InsightFace        │
│       │                                    │             │
│       ▼                                    ▼             │
│  YOLOv8-Pose (Spine Angle)         SleepRuleEngine      │
│       │                                    │             │
│  Safety Models:                    Event Manager        │
│  sg_fall.pt / sg_fight.pt /              │               │
│  sg_shout.pt / best.pt (weapon)          │               │
└────────────────────────────────────────┬─┘               
                                         │  POST /api/ai/events
                                         │  (X-AI-Service-Key)
┌────────────────────────────────────────▼────────────────┐
│              BACKEND (Spring Boot, Port 8087)            │
│                                                          │
│  AuthController ──► Spring Security (JWT + RBAC)        │
│  AiEventController ──► EventProcessingService           │
│  SleepSessionService / AlertService / ReportScheduler   │
│  EmailService (SMTP)                                     │
└──────────────┬──────────────────────────────────────────┘
               │                         │  REST + Bearer JWT
        MongoDB (27017)        ┌──────────▼───────────┐
               │               │  FRONTEND (Port 5173) │
        ┌──────┴───────┐       │  Dashboard / LiveCam  │
        │  Collections │       │  Reports / Alerts     │
        │  users        │       └──────────────────────┘
        │  persons      │
        │  sleep_sessions│
        │  movement_logs│
        │  daily_reports│
        │  monthly_reports│
        │  alerts       │
        └──────────────┘
```

---

## 4. Per-Frame AI Pipeline

Entry point: `ai-service/app/services/camera_worker.py → _process_frame()`

Thresholds in the following diagram are illustrative legacy values. Use `ai-service/.env.example` as the current example configuration: overlap `0.10`, posture angle `30` degrees, movement `0.05`, sleep duration `10` minutes, and debounce `5` seconds. Tune and validate thresholds against the target camera setup before deployment.

```
Frame In
   │
   ├─► [1] Weapon Detection (every frame)
   │       YOLOv11n + ByteTrack + TemporalTracker
   │       Alert if: pistol or knife detected
   │
   ├─► [2] Person + Bed Detection (every frame)
   │       YOLOv11n COCO classes: person(0), bed(59), chair(56)
   │       ByteTrack assigns stable track_ids
   │
   ├─► [3] Face Recognition (new track + every 15 frames)
   │       InsightFace buffalo_l → 512-dim embedding
   │       Cosine similarity ≥ 0.50 → resident match
   │
   ├─► [4] Pose Estimation (every frame, person crop)
   │       YOLOv8s-pose → shoulder/hip keypoints
   │       Spine angle θ = atan2(Δy, Δx) × 180/π
   │       θ < 45° → horizontal (sleeping)
   │
   ├─► [5] Sleep Rule Engine (every frame, per track)
   │       AWAKE → POSSIBLY_SLEEPING → SLEEPING
   │       Requires: overlap≥10% + θ<45° + movement<0.08
   │
   ├─► [6] Stale Track Pruning (every frame)
   │       Evict tracks not seen for >5s
   │
   ├─► [7] Fall + Fight Detection (every 15 frames)
   │       sg_fall.pt / sg_fight.pt → conf ≥ 0.45
   │
   └─► [8] Shout Detection (every 30 frames, if audio)
           sg_shout.pt → Mel spectrogram → P(shout) > 0.70
```

---

## 5. Event Flow (AI → Backend → Frontend)

```
AI CameraWorker
  → EventManager.publish_event()
    → In-memory history (served via /status)
    → HTTP POST :8087/api/ai/events  (header: X-AI-Service-Key)
       → EventProcessingService.processEvent()
          → SLEEP_START / WAKE_UP → SleepSessionService → MongoDB
          → MOVEMENT → movement_logs → MongoDB
          → FALL / FIGHT / SHOUT / WEAPON / UNKNOWN_PERSON
             → AlertService → MongoDB alerts collection
             → EmailService → SMTP to caretakers

Frontend React (polling every 2–3.5s)
  → GET /api/alerts → displays alert pills
  → GET /api/v1/live-camera/status → updates status panel
```

---

## 6. Security Architecture

```
Client Request
   │
   ▼
JwtAuthenticationFilter
   │ Extracts Bearer token from Authorization header
   │ Validates signature (HS256) + expiry
   ▼
SecurityContextHolder (UsernamePasswordAuthenticationToken)
   │
   ▼
@PreAuthorize("hasAnyRole('ADMIN','CARETAKER')")
   │
   ▼
Controller → Service → Repository → MongoDB
```

**Public endpoints (no auth):** `/api/auth/**`, `POST /api/ai/events` (guarded by `X-AI-Service-Key` header instead)

**RBAC Matrix:**

| Controller | ADMIN | CARETAKER |
|---|---|---|
| PersonController | ✅ | ✅ |
| AlertController | ✅ | ✅ |
| DailyReportController | ✅ | ✅ |
| MonthlyReportController | ✅ | ✅ |
| SleepSessionController | ✅ | ✅ |
| CameraController | ✅ | ✅ |
| POST /api/ai/events | Permitted All (X-AI-Service-Key) | - |

---

## 7. Database Schema (MongoDB Collections)

### `users`
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| email | String | unique |
| password | String | BCrypt hashed |
| role | Enum | ADMIN, CARETAKER |
| createdAt | DateTime | |

### `persons`
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| aiPersonId | String | e.g. RES-KFZ6TV |
| name | String | |
| room | String | |
| bed | String | |
| guardianContact | String | |
| faceRegistrationStatus | Enum | REGISTERED, NOT_REGISTERED |
| embeddingVector | double[] | 512-dim ArcFace |

### `sleep_sessions`
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| personId | ObjectId | ref persons |
| sleepStart | DateTime | ISO 8601 UTC |
| sleepEnd | DateTime | nullable for active |
| durationSeconds | long | |
| status | Enum | ACTIVE, COMPLETED |

### `alerts`
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| type | Enum | FALL, FIGHT, SHOUT, WEAPON, UNKNOWN_PERSON |
| residentId | String | AI person ID |
| confidence | double | model confidence |
| timestamp | DateTime | |
| status | Enum | ACTIVE, ACKNOWLEDGED |
| cameraId | String | |

### `movement_logs`
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| sessionId | ObjectId | ref sleep_sessions |
| score | double | body-heights/second |
| timestamp | DateTime | |

### `daily_reports` / `monthly_reports`
Auto-generated by `DailyReportScheduler` at 01:00 IST daily.

---

## 8. AI Model Inventory

| Model File | Architecture | Classes | Size | Trained? | Runtime? |
|---|---|---|---|---|---|
| `yolo11n.pt` | YOLO11n detection | 80 COCO | 5.4 MB | No (pretrained) | ✅ Yes |
| `yolov8s-pose.pt` | YOLOv8s-pose | 17 COCO keypoints | 22 MB | No (pretrained) | ✅ Yes |
| `sg_fall.pt` | YOLO pose classifier | fall, no_fall | 51 MB | Yes (offline) | ✅ Yes |
| `sg_fight.pt` | YOLO pose classifier | fight, no_fight | 51 MB | Yes (offline) | ✅ Yes |
| `sg_shout.pt` | Custom 3-conv CNN | no_shout, shout | 2.4 MB | Yes (offline) | ⚠️ Loaded (no audio path) |
| `weapon_detection/models/best.pt` | YOLO11n detection | pistol, knife, + 4 others | 5.2 MB | ✅ Yes (50 epochs) | ✅ Yes |
| `sleep_yolo_training/models/best.pt` | YOLO11n-cls | AWAKE, SLEEPING | 3.0 MB | ✅ Yes (35 epochs) | ❌ Not used |
| InsightFace `buffalo_l` | ArcFace 512-dim | n/a | Downloaded | No | ✅ Yes |

---

*Last updated: October 2026 | Maintained by: Aditi Mittal*

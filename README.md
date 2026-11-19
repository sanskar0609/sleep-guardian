# SleepGuardian AI — Intelligent CCTV Sleep Monitoring & Safety Alert System

[![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.3.2-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.112.0-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![YOLOv11](https://img.shields.io/badge/YOLO-v11n-00FFFF?logo=ultralytics&logoColor=black)](https://github.com/ultralytics/ultralytics)
[![Capacitor](https://img.shields.io/badge/Capacitor-6.2.0-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Firebase FCM](https://img.shields.io/badge/Firebase-FCM-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)

SleepGuardian AI is an enterprise-grade, non-invasive CCTV surveillance and healthcare monitoring platform. It combines real-time computer vision, deep learning facial recognition, pose-based sleep stage classification, and physical threat detection to monitor residents, elderly individuals, or patients without wearable sensors.

When safety emergencies (falls, unauthorized intruders, violent fights, weapons) or abnormal sleep behaviors occur, the system immediately generates alerts, logs them into MongoDB, and dispatches instant push notifications with loud sirens to caretakers and administrators via an Android mobile client built with Capacitor.

---

## Project Links

| Resource | Link |
|---|---|
| **GitHub Repository** | [github.com/sanskar0609/sleep-guardian](https://github.com/sanskar0609/sleep-guardian) |
| **Jira Board** | [megaproject-sleepguardian.atlassian.net/browse/SG](https://megaproject-sleepguardian.atlassian.net/browse/SG) |
| **Confluence Space** | [Sleep Guardian Wiki](https://megaproject-sleepguardian.atlassian.net/wiki/spaces/SG/overview) |
| **Figma Design** | [SleepGuardian UI Mockups](https://www.figma.com/design/dJRsbInWGFGdRAjamFbgkf/Untitled?node-id=1-2&t=2GTQ9NI8iKjZ9zyT-1) |
| **Presentation** | [Canva Slides](https://canva.link/m50wp3thfkcluc1) |
| **Overleaf Synopsis** | [Project Synopsis (Overleaf)](https://www.overleaf.com/6293318225gqqqkfcwkssh#865b93) |
| **Atlassian MCP Server** | [sooperset/mcp-atlassian](https://github.com/sooperset/mcp-atlassian) |

### Documentation

| File | Description |
|---|---|
| [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) | Local development & deployment setup |
| [docs/CLOUD_ARCHITECTURE.md](docs/CLOUD_ARCHITECTURE.md) | Cloud architecture and deployment design |
| [docs/TEST_SETS.md](docs/TEST_SETS.md) | Test cases and execution records |
| [docs/SLEEP_THRESHOLDS.md](docs/SLEEP_THRESHOLDS.md) | Sleep detection threshold benchmarks with academic paper references |
| [docs/PROJECT_LINKS_AND_FUTURE_SCOPE.md](docs/PROJECT_LINKS_AND_FUTURE_SCOPE.md) | Future scope and achieved milestones |

### Reports

| File | Description |
|---|---|
| [reports/B_Tech_Report.pdf](reports/B_Tech_Report.pdf) | Full B.Tech project report |
| [reports/Project_Synopsis.pdf](reports/Project_Synopsis.pdf) | Project synopsis |
| [reports/TurnItIn_Similarity_Report.pdf](reports/TurnItIn_Similarity_Report.pdf) | TurnItIn similarity check |
| [reports/TurnItIn_AI_Writing_Overview.pdf](reports/TurnItIn_AI_Writing_Overview.pdf) | TurnItIn AI writing overview |
| [reports/Internship_Evaluation_Aditi_Mittal.pdf](reports/Internship_Evaluation_Aditi_Mittal.pdf) | Internship evaluation report |

---

## Table of Contents

- [1. Project Overview](#1-project-overview)
- [2. Key Features](#2-key-features)
  - [AI Vision & Threat Detection](#ai-vision--threat-detection)
  - [Spring Boot Enterprise Backend](#spring-boot-enterprise-backend)
  - [React Web Management Dashboard](#react-web-management-dashboard)
  - [SleepGuardian Alert Mobile Application](#sleepguardian-alert-mobile-application)
- [3. Technology Stack](#3-technology-stack)
- [4. System Architecture](#4-system-architecture)
  - [Dataflow & Monitoring Architecture](#dataflow--monitoring-architecture)
  - [Emergency Alert & FCM Push Lifecycle](#emergency-alert--fcm-push-lifecycle)
  - [Cloud Deployment Architecture](#cloud-deployment-architecture)
- [5. Repository Structure](#5-repository-structure)
- [6. Prerequisites](#6-prerequisites)
- [7. Local Development Setup](#7-local-development-setup)
  - [7.1 MongoDB Database](#71-mongodb-database)
  - [7.2 Spring Boot Backend Service](#72-spring-boot-backend-service)
  - [7.3 FastAPI AI Microservice](#73-fastapi-ai-microservice)
  - [7.4 React Web Frontend](#74-react-web-frontend)
  - [7.5 Unified Startup (Windows & Linux)](#75-unified-startup-windows--linux)
- [8. Environment Variables Reference](#8-environment-variables-reference)
  - [Spring Boot Backend](#spring-boot-backend)
  - [FastAPI AI Service](#fastapi-ai-service)
  - [Web Frontend](#web-frontend)
  - [Capacitor Mobile App](#capacitor-mobile-app)
- [9. Cloud Architecture & Deployment](#9-cloud-architecture--deployment)
  - [9.1 Web Frontend Static Hosting](#91-web-frontend-static-hosting)
  - [9.2 Spring Boot Backend Containerization](#92-spring-boot-backend-containerization)
  - [9.3 FastAPI AI Microservice Deployment & Hardware](#93-fastapi-ai-microservice-deployment--hardware)
  - [9.4 MongoDB Atlas Deployment](#94-mongodb-atlas-deployment)
  - [9.5 Firebase Cloud Messaging Setup](#95-firebase-cloud-messaging-setup)
  - [9.6 Recommended Cloud Deployment Order](#96-recommended-cloud-deployment-order)
- [10. React + Capacitor Android Application](#10-react--capacitor-android-application)
  - [Local Testing APK Generation](#local-testing-apk-generation)
  - [Production Release APK Generation](#production-release-apk-generation)
  - [Dynamic In-App Server Switching](#dynamic-in-app-server-switching)
- [11. API Documentation](#11-api-documentation)
  - [Authentication & Users](#authentication--users)
  - [Residents / Persons](#residents--persons)
  - [Cameras & Live Streaming](#cameras--live-streaming)
  - [Safety Events & Threat Alerts](#safety-events--threat-alerts)
  - [Mobile Devices & FCM Push](#mobile-devices--fcm-push)
  - [AI Microservice Endpoints](#ai-microservice-endpoints)
- [12. Authentication & Role-Based Access Control](#12-authentication--role-based-access-control)
- [13. Security Best Practices](#13-security-best-practices)
- [14. Automated & Manual Testing](#14-automated--manual-testing)
- [15. Troubleshooting Guide](#15-troubleshooting-guide)
- [16. Local vs. Cloud Comparison](#16-local-vs-cloud-comparison)
- [17. Maintenance & Health Monitoring](#17-maintenance--health-monitoring)
- [18. Future Enhancements](#18-future-enhancements)
- [19. Project Authors](#19-project-authors)
- [20. License](#20-license)

---

## 1. Project Overview

### Problem Statement
Traditional patient and elderly sleep monitoring relies heavily on intrusive wearables (smartwatches, chest straps, pulse oximeters) which cause discomfort, become unfastened during the night, or require constant recharging. Standard CCTV cameras, on the other hand, produce hundreds of hours of unreviewed footage, forcing staff to react after an adverse incident (bed fall, medical emergency, physical altercation) has already transpired.

### Proposed Solution
**SleepGuardian AI** bridges this gap by transforming ordinary IP/RTSP CCTV streams and uploaded video feeds into an intelligent safety telemetry pipeline:
1. **Zero Wearables**: Monitors sleep, awake states, and bed restlessness completely non-invasively through ambient video.
2. **Instant Threat Identification**: Flags critical safety incidents (falls, weapons, physical aggression, room intrusion) in fractions of a second using YOLOv11 and InsightFace.
3. **Targeted Caretaker Dispatch**: Dispatches critical notifications with loud siren overrides directly to caretakers' mobile devices via Firebase Cloud Messaging (FCM).
4. **Multilingual Inclusivity**: Full UI internationalization supporting **English**, **Hindi (हिन्दी)**, and **Marathi (मराठी)**.

---

## 2. Key Features

### AI Vision & Threat Detection
- **YOLOv11 Detection & ByteTrack**: Real-time object and person detection running at inference latencies suitable for live CCTV monitoring.
- **InsightFace Recognition**: Deep facial feature extraction (512-dim embeddings) matching residents to unique patient profiles.
- **MediaPipe Pose Estimation**: Skeletal landmark tracking evaluating recumbent angles and bed overlap ratios.
- **Sleep Rule Engine**: A multi-condition state machine that confirms sleep only when all three criteria are simultaneously sustained — no single cue alone is sufficient:

  ```
  SLEEPING = (overlap_ratio ≥ 0.10)      ← bed occupancy (IoU)
           AND (spine_angle < 30°)        ← horizontal posture
           AND (movement_score < 0.05)    ← body stillness
           sustained for ≥ 600 s         ← 10-min onset window
           with 5 s debounce on exit      ← wake hysteresis
  ```

  Thresholds are grounded in AASM clinical guidelines and actigraphy literature — see [`docs/SLEEP_THRESHOLDS.md`](docs/SLEEP_THRESHOLDS.md) for full references.
- **Weapon & Violence Pipeline**: Detects firearms, edged weapons (knives), aggressive fighting, and sudden falls.
- **MJPEG Live Stream Server**: Serves annotated live video feeds with bounding boxes, person labels, and confidence overlays.

### Spring Boot Enterprise Backend
- **Stateless JWT Security**: BCrypt password hashing and token validation with configurable expiration.
- **Role-Based Access Control (RBAC)**: Distinct permissions for `ADMIN` and `CARETAKER` roles.
- **Event Forwarding & Mirroring**: Ingests high-frequency computer vision events from FastAPI, normalizes them, and persists them into MongoDB collections.
- **Unified Alert Management**: Real-time status transitions (`OPEN` / `ACTIVE`, `ACKNOWLEDGED`, `RESOLVED`) and severity assignments (`CRITICAL`, `WARNING`, `GENERAL`).
- **Emergency Mail Dispatch**: Automated SMTP email dispatches with incident snapshots.
- **Dynamic Port & Host Binding**: Externalized configuration ready for Docker, Heroku, Render, and AWS container platforms.

### React Web Management Dashboard
- **Telemetry & Live Graphs**: Visualizes movement frequency, sleep duration, and efficiency using Recharts.
- **Live Camera Control Room**: Switch between IP cameras, RTSP streams, or uploaded video files for instant inference testing.
- **Resident Directory**: Create, edit, and inspect patient profiles with photo face registration.
- **Safety Events Ledger**: Filter, inspect, and acknowledge historical safety threats and camera status.
- **Language Switcher**: Instant localization switching between English, Hindi, and Marathi.

### SleepGuardian Alert Mobile Application
- **Pure JavaScript Capacitor Architecture**: Web-based React 18 frontend packaged into a native Android APK (zero React Native, zero TypeScript).
- **Targeted Caretaker Assignment**: Administrators can assign specific alerts to caretakers; assigned caretakers receive targeted push notifications.
- **Emergency Loud Siren Override**: Sounds a pulsing siren with haptic vibration for critical alerts, even when device volume is low.
- **Prominent Siren Controls**: Global emergency overlay and floating "Stop Buzzer" buttons enable one-tap silencing without disrupting incident tracking.
- **Dynamic Server Switching**: In-app toggle between Local LAN (`http://<LAN_IP>:8087`), Production Cloud (`https://api.yourdomain.com`), or custom URLs without recompiling the APK.

---

## 3. Technology Stack

| Layer | Component | Version | Purpose |
|---|---|---|---|
| **AI / Vision** | Python | `3.11+` | Microservice runtime |
| | FastAPI | `0.112.0` | High-performance asynchronous REST API |
| | Ultralytics YOLOv11 | `8.3.0` (`yolo11n.pt`) | Object, human, and weapon detection |
| | InsightFace | `0.7.3` | Deep facial recognition and embedding generation |
| | ONNX Runtime | `1.19.0` | Optimized model execution engine |
| | MediaPipe | `0.10.14` | Skeletal landmark extraction and posture analysis |
| | OpenCV | `4.10.0.84` | Video decoding, frame transformations, MJPEG streaming |
| **Backend** | Java | `17 (LTS)` | Spring Boot runtime |
| | Spring Boot | `3.3.2` | Enterprise REST API and security framework |
| | Spring Data MongoDB | `3.3.2` | Reactive and document-based database abstraction |
| | Spring Security | `3.3.2` | JWT stateless authentication & authorization |
| | Firebase Admin SDK | `9.3.0` | Server-side FCM push notification dispatch |
| | Jakarta Mail | `3.3.2` | Automated SMTP alert email notification |
| **Database** | MongoDB | `7.0 / Atlas` | Document store for users, alerts, telemetry, residents |
| **Frontend** | React | `19.2.8` | Component-based user interface |
| | Vite | `8.2.0` | Next-generation build tool & dev server |
| | Tailwind CSS | `3.4.19` | Utility-first responsive styling |
| | React Router DOM | `7.18.2` | Single-page application routing |
| | Recharts | `3.10.1` | Interactive sleep telemetry charting |
| | i18next | `26.7.1` | Localization (English, Hindi, Marathi) |
| **Mobile App** | React | `18.3.1` | Mobile web application UI |
| | Capacitor | `6.2.0` | Native Android wrapper |
| | Capacitor Push Notifications | `6.0.3` | Native FCM notification handler |
| | Capacitor Local Notifications| `6.1.1` | Native foreground banner notifications |
| | Capacitor Preferences | `6.0.3` | Native key-value server configuration persistence |
| **DevOps** | Docker & Compose | `3.8+` | Multi-container local and production deployment |
| | Nginx | `Alpine` | Production SPA static reverse proxy and asset cache |

---

## 4. System Architecture

### Dataflow & Monitoring Architecture

```mermaid
flowchart TD
    subgraph Capture["1. Video Capture"]
        CCTV["CCTV / RTSP Camera\n(or Video File / IP Webcam)"]
    end

    subgraph AIService["2. FastAPI AI Service (:8000)"]
        YOLO["YOLOv11 Detection\n(Person & Threat Objects)"]
        Insight["InsightFace\n(Facial Recognition)"]
        MediaPipe["MediaPipe Pose\n(Angle & Bed Overlap)"]
        RuleEngine["Sleep Rule Engine\n(State: AWAKE / SLEEPING)"]
        StreamServer["MJPEG Streamer\n(/api/v1/live-camera/stream)"]
    end

    subgraph Backend["3. Spring Boot Backend (:8087)"]
        AiClient["AiEventController\n(/api/ai/events)"]
        SafetySvc["SafetyEventService\n(Event Deduplication & Cooldown)"]
        AlertRepo["Alert Management\n(Severity & Caretaker Assign)"]
        FCMService["PushNotificationService\n(Firebase Admin SDK)"]
    end

    subgraph Storage["4. Database Layer"]
        MongoDB[("MongoDB 7.0\n(Atlas / Local)")]
    end

    subgraph Clients["5. Presentation Clients"]
        WebDash["React Web Dashboard (:5173 / :80)\n(Live Video, Telemetry, Reports)"]
        MobileApp["SleepGuardian Alert APK\n(Caretaker Push & Loud Buzzer)"]
    end

    CCTV --> YOLO
    YOLO --> Insight
    YOLO --> MediaPipe
    MediaPipe --> RuleEngine
    RuleEngine --> StreamServer
    RuleEngine -- "HTTP POST (Event JSON)" --> AiClient
    StreamServer -- "MJPEG Video Stream" --> WebDash
    AiClient --> SafetySvc
    SafetySvc --> AlertRepo
    AlertRepo --> MongoDB
    AlertRepo --> FCMService
    FCMService -- "FCM Message" --> MobileApp
    WebDash -- "REST API (JWT)" --> Backend
    MobileApp -- "REST API (JWT)" --> Backend
```

### Emergency Alert & FCM Push Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Resident as Resident / Bed
    participant AI as FastAPI AI Service
    participant Backend as Spring Boot Backend
    participant DB as MongoDB
    participant FCM as Firebase Cloud Messaging
    actor Caretaker as Caretaker (Android App)

    Resident->>AI: Sudden Fall / Weapon / Intrusion Detected
    AI->>AI: Classify Threat (Severity: CRITICAL, Confidence > 80%)
    AI->>Backend: POST /api/ai/events (Event Payload + Camera ID)
    Backend->>Backend: Check Cooldown (Prevent Duplicate Spam)
    Backend->>DB: Save Alert (Status: OPEN, Severity: CRITICAL)
    Backend->>FCM: Dispatch FCM High-Priority Message
    FCM->>Caretaker: Native Notification + Loud Alarm Siren
    Note over Caretaker: Siren rings continuously until silenced
    Caretaker->>Caretaker: Tap "Stop Buzzer Now" / Open Alert
    Caretaker->>Backend: POST /api/mobile/alerts/{id}/acknowledge
    Backend->>DB: Update Status -> ACKNOWLEDGED
    Backend-->>Caretaker: Sync OK (Buzzer Silenced)
    Caretaker->>Backend: PUT /api/mobile/alerts/{id}/manage (Status: RESOLVED)
    Backend->>DB: Update Status -> RESOLVED
```

### Cloud Deployment Architecture

```mermaid
flowchart LR
    subgraph Edge["Local Facility / Camera LAN"]
        Cam["CCTV Cameras\nRTSP / ONVIF"]
        EdgeAI["Edge / Local Gateway\nFastAPI AI Service"]
    end

    subgraph Cloud["Public Cloud Infrastructure (HTTPS)"]
        LB["Cloud Load Balancer\nReverse Proxy (Nginx)"]
        CloudBackend["Spring Boot Backend\n(Render / Railway / AWS ECS)"]
        CloudWeb["Static Web Hosting\n(Vercel / Netlify / S3)"]
        Atlas[("MongoDB Atlas\nManaged Replica Set")]
    end

    subgraph External["External Cloud Services"]
        GoogleFCM["Google Firebase\nCloud Messaging (FCM)"]
    end

    subgraph Mobile["End Users"]
        AndroidDevice["Caretaker Android Device\nSleepGuardian APK"]
    end

    Cam --> EdgeAI
    EdgeAI -- "Encrypted HTTPS Tunnel" --> LB
    CloudWeb -- "HTTPS API Calls" --> LB
    LB --> CloudBackend
    CloudBackend --> Atlas
    CloudBackend -- "FCM Push" --> GoogleFCM
    GoogleFCM -- "Push Notification" --> AndroidDevice
    AndroidDevice -- "HTTPS (Port 443 / 8087)" --> LB
```

---

## 5. Repository Structure

```
sleep-guardian/
│
├── ai-service/                             # Python FastAPI Computer Vision Microservice
│   ├── app/
│   │   ├── api/                            # REST Endpoints (health, camera, face, live, weapon)
│   │   ├── core/                           # Configuration (pydantic-settings), logging
│   │   ├── schemas/                        # Pydantic validation schemas
│   │   ├── services/                       # YOLO detector, face recognizer, sleep rule engine
│   │   └── weapon/                         # Dedicated threat & weapon detection pipeline
│   ├── model_testing/                      # AI validation test fixtures and scripts
│   ├── Dockerfile                          # Production container specification (Python 3.11-slim)
│   ├── requirements.txt                    # Python dependencies
│   ├── yolo11n.pt                          # YOLOv11 nano model weights
│   └── .env.example                        # Template for AI service environment configuration
│
├── backend/                                # Spring Boot Enterprise REST API Service
│   ├── src/main/java/com/sleepguardian/
│   │   ├── ai/                             # REST client communication with FastAPI
│   │   ├── config/                         # SecurityConfig, FirebaseConfig, DataSeeder
│   │   ├── controller/                     # REST API Controllers (Alert, Auth, Camera, Mobile)
│   │   ├── dto/                            # Data Transfer Objects
│   │   ├── entity/                         # MongoDB Document entities (Alert, User, DeviceToken)
│   │   ├── repository/                     # Spring Data MongoDB Repositories
│   │   ├── security/                       # JWT authentication filters & token utilities
│   │   └── service/                        # Business logic, FCM push, email dispatch
│   ├── src/main/resources/
│   │   ├── application.properties          # Base & local development properties
│   │   ├── application-prod.properties     # Production profile properties
│   │   └── firebase-service-account.json.example # Template for Firebase private key
│   ├── Dockerfile                          # Multi-stage production container build (Temurin 17 JRE)
│   └── pom.xml                             # Maven build and dependency definition
│
├── frontend/                               # React 19 + Vite Web Monitoring Dashboard
│   ├── src/
│   │   ├── api/                            # Centralized Axios API instances & interceptors
│   │   ├── components/                     # UI components (charts, navbar, cards, badges)
│   │   ├── locales/                        # Translation dictionaries (English, Hindi, Marathi)
│   │   ├── pages/                          # Views (Dashboard, LiveCamera, Alerts, Residents)
│   │   └── utils/                          # Formatting, date utilities, status helpers
│   ├── Dockerfile                          # Production Nginx SPA container
│   ├── nginx.conf                          # Nginx SPA fallback configuration
│   ├── package.json                        # Frontend dependencies and scripts
│   └── .env.example                        # Web frontend environment template
│
├── android_app/                            # Capacitor Android Mobile Application
│   ├── android/                            # Native Android Studio Gradle Project
│   ├── src/
│   │   ├── components/                     # Mobile cards, bottom nav, EmergencyAlarmOverlay
│   │   ├── context/                        # AuthContext, AlertContext (global alarm state)
│   │   ├── pages/                          # Screens (Dashboard, AlertDetails, ServerConfig)
│   │   └── services/                       # alarmSound (siren oscillator), fcmService, api
│   ├── capacitor.config.json               # Capacitor wrapper settings (appId, server url)
│   ├── google-services.json.example        # Template for Android Firebase configuration
│   ├── SleepGuardian-Alert-Release.apk     # Pre-compiled, signed Android release package
│   └── package.json                        # Mobile dependencies and scripts
│
├── docker-compose.yml                      # Unified multi-service deployment orchestration
├── CLOUD_DEPLOYMENT_GUIDE.md               # In-depth cloud infrastructure guide
├── start_all.ps1                           # Windows 1-click startup automation script
├── start_all.sh                            # Linux/macOS 1-click startup script
├── test_mobile_flow.py                     # CLI verification test for mobile API endpoints
└── README.md                               # Root project documentation (this file)
```

---

## 6. Prerequisites

Ensure the following tools are installed and available on your system path:

| Tool | Recommended Version | Verification Command | Purpose |
|---|---|---|---|
| **Git** | `2.40+` | `git --version` | Version control |
| **Node.js** | `v20.x` or `v22.x LTS` | `node -v` | Frontend & mobile build environment |
| **npm** | `10.x+` | `npm -v` | Package manager |
| **Java JDK** | `17 LTS` | `java -version` | Spring Boot backend compilation |
| **Apache Maven** | `3.9.x` | `mvn -v` | Backend build tool |
| **Python** | `3.11.x` | `python --version` | AI service runtime |
| **MongoDB** | `6.0+` or `7.0` | `mongod --version` | Local database engine |
| **Android Studio** | `Hedgehog (2023.1+)` | N/A | Android APK compilation (SDK 33/34) |
| **Docker & Compose** | `24.0+` / `v2+` | `docker --version` | Containerized execution |

---

## 7. Local Development Setup

Clone the repository to your development machine:

```bash
git clone https://github.com/sanskar0609/sleep-guardian.git
cd sleep-guardian
```

### 7.1 MongoDB Database
Ensure a local MongoDB server is running on port `27017`:
```bash
# If using local MongoDB service (Windows):
net start MongoDB

# Or start via Docker:
docker run -d --name sleepguardian-mongo -p 27017:27017 mongo:7.0
```
Verify connectivity:
```bash
mongosh mongodb://localhost:27017/sleepguardian
```

---

### 7.2 Spring Boot Backend Service

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Configure Firebase credentials:
   - Copy `src/main/resources/firebase-service-account.json.example` to `src/main/resources/firebase-service-account.json`.
   - Paste your actual Firebase Service Account private key JSON into this file. *(If omitted, backend starts with FCM push disabled).*
3. Build and execute:
   ```bash
   # Windows PowerShell:
   mvn clean spring-boot:run

   # Or compile JAR:
   mvn clean package -DskipTests
   java -jar target/backend-0.0.1-SNAPSHOT.jar
   ```
4. Verify backend health:
   ```bash
   curl http://localhost:8087/api/health
   # Expected output: {"success":true,"message":"Service is healthy","data":{"status":"UP","databaseConnected":true}}
   ```
   *The backend seeds initial test accounts on first boot: `admin@example.com` (pass: `admin123`) and `caretaker@example.com` (pass: `password`).*

---

### 7.3 FastAPI AI Microservice

1. Navigate to the AI service directory:
   ```bash
   cd ai-service
   ```
2. Create and activate a Python virtual environment:
   ```bash
   # Windows PowerShell:
   python -m venv venv
   .\venv\Scripts\Activate.ps1

   # Linux / macOS:
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install required dependencies:
   ```bash
   pip install --upgrade pip
   pip install -r requirements.txt
   ```
4. Confirm `yolo11n.pt` weights file exists in `ai-service/`.
5. Launch the FastAPI application:
   ```bash
   python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```
6. Verify service health:
   ```bash
   curl http://127.0.0.1:8000/health
   # Expected output: {"status":"healthy","yolo_model":"loaded","face_recognizer":"loaded"}
   ```

---

### 7.4 React Web Frontend

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Ensure `.env.development` exists with:
   ```env
   VITE_APP_ENV=local
   VITE_API_BASE_URL=http://localhost:8087
   VITE_AI_BASE_URL=http://127.0.0.1:8000
   ```
4. Start the Vite development server:
   ```bash
   npm run dev
   ```
5. Open your browser at `http://localhost:5173`. Log in using `admin@example.com` / `admin123`.

---

### 7.5 Unified Startup (Windows & Linux)

To boot the entire stack with a single command:

#### Windows (PowerShell)
```powershell
.\start_all.ps1
```
*This automatically stops stale processes on ports 8000, 8087, and 5173, then launches Backend, AI Service, and Frontend into dedicated terminal windows.*

#### Linux / macOS (Bash)
```bash
chmod +x start_all.sh
./start_all.sh
```

---

## 8. Environment Variables Reference

### Spring Boot Backend

| Variable | Config Property | Description | Default / Example | Required |
|---|---|---|---|---|
| `SERVER_PORT` / `PORT` | `server.port` | Binding port | `8087` | No |
| `SPRING_PROFILES_ACTIVE`| `spring.profiles.active` | Profile (`default`, `prod`) | `default` | No |
| `MONGODB_URI` | `spring.data.mongodb.uri` | Database connection string | `mongodb://localhost:27017/sleepguardian` | **Yes** |
| `JWT_SECRET` | `jwt.secret` | Signing key (min 32 bytes) | `development-secret-change-me...` | **Yes in Prod** |
| `JWT_EXPIRATION` | `jwt.expiration` | Token lifetime (ms) | `86400000` (24h) | No |
| `AI_SERVICE_URL` | `ai.service.base-url` | Endpoint for AI calls | `http://127.0.0.1:8000` | **Yes** |
| `AI_SERVICE_SECRET` | `ai.service.secret` | Shared secret with AI | `development-secret-key-change-me` | **Yes** |
| `CORS_ALLOWED_ORIGINS` | `cors.allowed.origins` | Allowed browser origins | `*` | No |
| `FIREBASE_CONFIG_PATH` | `firebase.config.path` | Service account JSON path | `classpath:firebase-service-account.json` | No (for FCM) |
| `MAIL_HOST` | `spring.mail.host` | SMTP server host | `smtp.gmail.com` | No |
| `MAIL_USERNAME` | `spring.mail.username` | SMTP account email | User email | No |
| `MAIL_PASSWORD` | `spring.mail.password` | SMTP App password | App password | No |

### FastAPI AI Service

| Variable | Config Property | Description | Default / Example | Required |
|---|---|---|---|---|
| `HOST` | `settings.HOST` | Server binding address | `0.0.0.0` | No |
| `PORT` | `settings.PORT` | Server listening port | `8000` | No |
| `APP_ENV` | `settings.APP_ENV` | Environment name | `development` | No |
| `DEBUG` | `settings.DEBUG` | Debug verbosity | `true` | No |
| `BACKEND_EVENT_URL` | `settings.BACKEND_EVENT_URL` | Event ingestion endpoint | `http://127.0.0.1:8087/api/ai/events`| **Yes** |
| `BACKEND_SERVICE_KEY` | `settings.BACKEND_SERVICE_KEY`| Secret header key | `development-secret-key-change-me` | **Yes** |
| `CORS_ORIGINS` | `settings.CORS_ORIGINS` | CORS whitelist | `*` | No |
| `YOLO_MODEL_PATH` | `settings.YOLO_MODEL_PATH` | Model weights file | `yolo11n.pt` | **Yes** |

### Web Frontend & Capacitor Mobile App

> [!WARNING]
> Vite variables prefixed with `VITE_` are bundled directly into client JavaScript. **Never put private keys, passwords, or database secrets into frontend `.env` files.**

| Variable | Description | Local Value (Example) | Production Value (Example) |
|---|---|---|---|
| `VITE_APP_ENV` | Environment identifier | `local` | `production` |
| `VITE_API_BASE_URL` | Spring Boot REST API | `http://localhost:8087` (Web)<br>`http://10.226.179.36:8087` (Mobile) | `https://api.yourdomain.com` |
| `VITE_AI_BASE_URL` | FastAPI AI Service | `http://127.0.0.1:8000` (Web)<br>`http://10.226.179.36:8000` (Mobile) | `https://ai.yourdomain.com` |

---

## 9. Cloud Architecture & Deployment

### 9.1 Web Frontend Static Hosting
The React frontend is built as static files and can be deployed to any static CDN (Vercel, Netlify, Cloudflare Pages, AWS S3/CloudFront).

```bash
cd frontend
# 1. Build production bundle using production environment variables
npm run build:prod

# 2. Output is located in dist/
```
- **Routing Configuration**: To support React Router HTML5 browser routing, configure single-page application fallback so all routes serve `index.html` (see `frontend/nginx.conf`).

---

### 9.2 Spring Boot Backend Containerization

Build the production multi-stage Docker image:
```bash
cd backend
docker build -t sleepguardian-backend:latest .
```
Run container with injected environment variables:
```bash
docker run -d \
  --name sleepguardian-backend \
  -p 8087:8087 \
  -e SPRING_PROFILES_ACTIVE="prod" \
  -e MONGODB_URI="mongodb+srv://admin:<password>@cluster0.mongodb.net/sleepguardian?retryWrites=true&w=majority" \
  -e JWT_SECRET="your-256-bit-secure-random-secret-key" \
  -e CORS_ALLOWED_ORIGINS="https://sleepguardian.yourdomain.com" \
  -e AI_SERVICE_URL="https://ai.yourdomain.com" \
  -e AI_SERVICE_SECRET="your-service-secret" \
  sleepguardian-backend:latest
```
Verify container status:
```bash
curl http://localhost:8087/api/health
```

---

### 9.3 FastAPI AI Microservice Deployment & Hardware

#### Hardware & Compute Requirements
- **CPU Inference**: `yolo11n.pt` operates efficiently on modern multi-core x86_64 CPUs for 1–2 simultaneous video streams at 5–15 FPS.
- **GPU Inference**: Recommended for production facilities monitoring 3+ concurrent CCTV camera feeds (NVIDIA T4, RTX 3060, or A10G with CUDA).

#### CCTV Network Topology Constraints
CCTV cameras on physical facility LANs cannot be reached directly by cloud servers unless bridged:
1. **Edge Node (Recommended)**: Deploy the FastAPI AI container locally on a mini-PC (e.g. Intel NUC or NVIDIA Jetson) within the facility camera network. The AI service processes RTSP frames locally and dispatches JSON events to the cloud Spring Boot backend via outbound HTTPS.
2. **Site-to-Cloud VPN**: Configure a WireGuard or IPsec VPN tunnel between the cloud VPC and the physical facility router.

Build and run container:
```bash
cd ai-service
docker build -t sleepguardian-ai:latest .
docker run -d -p 8000:8000 \
  -e BACKEND_EVENT_URL="https://api.yourdomain.com/api/ai/events" \
  -e BACKEND_SERVICE_KEY="your-service-secret" \
  sleepguardian-ai:latest
```

---

### 9.4 MongoDB Atlas Deployment

1. Create a cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create an administrative database user and password.
3. Under **Network Access**, allow the public IP of your Spring Boot backend (or `0.0.0.0/0` with strong authentication).
4. Obtain the connection string:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/sleepguardian?retryWrites=true&w=majority
   ```
5. Set `MONGODB_URI` on your backend.

---

### 9.5 Firebase Cloud Messaging Setup

1. Open [Firebase Console](https://console.firebase.google.com/) and create a project (`SleepGuardian`).
2. Add an **Android App** with package name `com.sleepguardian.alert`.
3. Download `google-services.json` and place it in `android_app/android/app/`.
4. Go to **Project Settings → Service Accounts** and generate a new private key.
5. In your production backend, mount this file securely (e.g. `/etc/secrets/firebase-service-account.json`) and set:
   ```bash
   FIREBASE_CONFIG_PATH=/etc/secrets/firebase-service-account.json
   ```

---

### 9.6 Recommended Cloud Deployment Order

```
1. MongoDB Atlas ──► 2. Spring Boot Backend ──► 3. FastAPI AI Service ──► 4. Web Dashboard ──► 5. Mobile App
```
*Always deploy database and backend APIs first so health checks and dependent services validate successfully during deployment.*

---

## 10. React + Capacitor Android Application

The `android_app` project is a hybrid mobile app using pure React 18, Vite, Tailwind CSS, and Capacitor 6.

### Local Testing APK Generation

```bash
cd android_app

# 1. Install dependencies
npm install

# 2. Build web assets
npm run build

# 3. Sync web bundle to Android assets
node node_modules/@capacitor/cli/bin/capacitor copy android

# 4. Compile debug/release APK using Gradle
cd android
.\gradlew.bat assembleRelease
```
The output APK is generated at:
`android/app/build/outputs/apk/release/app-release.apk`
Copy to root of `android_app`:
```bash
copy android\app\build\outputs\apk\release\app-release.apk SleepGuardian-Alert-Release.apk
```

### Production Release APK Generation

```bash
cd android_app

# 1. Build with production environment configuration
npm run build:prod

# 2. Sync to Android project
node node_modules/@capacitor/cli/bin/capacitor copy android

# 3. Open in Android Studio for Play Store signed bundle (AAB) or signed APK:
npx cap open android
```

### Dynamic In-App Server Switching
Users do not need to recompile the APK when switching servers. Inside the app, navigate to **Settings → Server Configuration**:
- **Local Server (Wi-Fi LAN)**: Connects to your workstation (`http://10.226.179.36:8087`).
- **Cloud Server (HTTPS)**: Connects to `https://api.yourdomain.com`.
- **Custom Server**: Custom staging or reverse-proxy IP.
- Features a **Live Test Connection** button that checks server health before saving.

---

## 11. API Documentation

### Authentication & Users

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/login` | Authenticate user & return JWT token | No |
| `POST` | `/api/auth/register` | Register new user account | No |
| `POST` | `/api/auth/send-otp` | Request email OTP for verification | No |
| `GET` | `/api/auth/me` | Fetch authenticated profile & role | **Yes (JWT)** |

#### Sample Request (`POST /api/auth/login`):
```json
{
  "email": "admin@example.com",
  "password": "admin123"
}
```
#### Sample Response:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "672b1234abcd",
      "name": "Admin",
      "email": "admin@example.com",
      "role": "ADMIN"
    }
  }
}
```

---

### Residents / Persons

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/persons` | List all registered residents | **Yes** |
| `POST` | `/api/persons` | Create a new resident profile | **Yes** |
| `GET` | `/api/persons/{id}` | Get resident details and bed ID | **Yes** |
| `PUT` | `/api/persons/{id}` | Update resident information | **Yes** |
| `DELETE`| `/api/persons/{id}` | Delete resident record | **Yes (ADMIN)** |
| `POST` | `/api/persons/{id}/faces`| Upload facial photos for AI recognition | **Yes** |

---

### Safety Events & Threat Alerts

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/v1/safety/events` | List historical computer vision safety events | **Yes** |
| `POST` | `/api/v1/safety/events` | Internal webhook for AI threat emission | No (Shared Key) |
| `PUT` | `/api/v1/safety/events/{id}/status` | Update safety event resolution | **Yes** |
| `GET` | `/api/alerts` | Get general system alerts | **Yes** |

---

### Mobile Devices & FCM Push

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/mobile/health` | Health probe for Android app connection | No |
| `POST` | `/api/mobile/devices/register` | Register FCM device token for logged-in user | No / Optional |
| `POST` | `/api/mobile/devices/unregister` | Deactivate FCM device token on logout | No |
| `GET` | `/api/mobile/alerts` | List all unified mobile alerts | No / Optional |
| `GET` | `/api/mobile/alerts/active` | List open active alerts | No / Optional |
| `POST` | `/api/mobile/alerts/{id}/acknowledge` | Acknowledge alert & silence buzzer | No / Optional |
| `POST` | `/api/mobile/alerts/{id}/resolve` | Mark alert as resolved | No / Optional |
| `GET` | `/api/mobile/caretakers` | Fetch all caretakers for alert assignment | No / Optional |
| `PUT` | `/api/mobile/alerts/{id}/manage` | Admin reassigns caretaker or updates severity | No / Optional |
| `POST` | `/api/mobile/test-push` | Trigger test push alert with siren | No |

---

### AI Microservice Endpoints

| Method | Endpoint | Description | Parameters |
|---|---|---|---|
| `GET` | `/health` | Health & model initialization status | None |
| `POST` | `/api/v1/live-camera/start` | Start live camera inference worker | `{"url": "rtsp://..."}` |
| `POST` | `/api/v1/live-camera/stop` | Terminate inference worker | None |
| `GET` | `/api/v1/live-camera/status` | Real-time sleep state and duration metrics | None |
| `GET` | `/api/v1/live-camera/stream` | Multi-part JPEG annotated video feed | `?t=timestamp` |
| `POST` | `/register-face` | Register resident face embedding | `person_id`, `file` |
| `POST` | `/detect` | Weapon & violence inference pipeline | Image multipart |

---

## 12. Authentication & Role-Based Access Control

SleepGuardian enforces granular Role-Based Access Control:

```
                  ┌──────────────┐
                  │   User Login │
                  └──────┬───────┘
                         ▼
             [ BCrypt Password Match ]
                         ▼
             [ Generate JWT Bearer Token ]
                         │
         ┌───────────────┴───────────────┐
         ▼                               ▼
    Role: ADMIN                   Role: CARETAKER
    ───────────                   ───────────────
    • Full CRUD on residents       • View assigned residents
    • Assign alerts to caretakers • Acknowledge alerts
    • Downgrade alert severity    • Silence sirens
    • System configuration        • View daily telemetry
```

### Default Seeded Users
Upon initial launch, `DataSeeder.java` initializes the following accounts:
- **Admin**: `admin@example.com` / `admin123`
- **Secondary Admin**: `rahul@example.com` / `password`
- **Caretaker**: `caretaker@example.com` / `password`

---

## 13. Security Best Practices

1. **Keep Secrets Out of Version Control**:
   - Never commit `*-firebase-adminsdk-*.json`, `firebase-service-account.json`, or `.env.production`.
   - `.gitignore` is configured to prevent accidental staging. Always use `.example` templates.
2. **Rotate Production JWT Secrets**:
   - The default development secret must be replaced in production with a 256-bit cryptographically secure string:
     ```bash
     openssl rand -base64 32
     ```
3. **CORS Restrictions**:
   - In production, change `CORS_ALLOWED_ORIGINS` from `*` to your exact frontend domain (`https://sleepguardian.yourdomain.com`).
4. **Android Cleartext Traffic**:
   - Android cleartext HTTP is permitted only for local LAN development (`10.x.x.x` and `192.168.x.x`). Production builds must communicate via HTTPS.
5. **Sanitize Logs**:
   - Passwords and private keys are excluded from backend logging outputs.

---

## 14. Automated & Manual Testing

The project has automated test coverage across all three service layers.

---

### Frontend — Vitest + React Testing Library

**63 tests** across 5 files, located in `frontend/src/__tests__/`:

```
src/__tests__/
├── setup.js                          ← Global test setup (i18n mock, console.error suppression)
├── utils/
│   ├── formatDuration.test.js        ← 13 tests  (zero, negative, hours+minutes, edge cases)
│   ├── formatDate.test.js            ← 15 tests  (formatDate, formatTime, formatDateTime, formatNumber)
│   └── status.test.js                ← 11 tests  (deriveResidentStatus — SLEEPING / AWAKE / OFFLINE logic)
└── components/
    ├── common.test.jsx               ← 12 tests  (EmptyState, ErrorMessage, Loading)
    └── dashboard.test.jsx            ← 12 tests  (SleepStatusBadge, StatCard)
```

Run the test suite:
```bash
cd frontend
npm test                  # run all tests once
npm run test:watch        # re-run on file change
npm run test:coverage     # generate HTML coverage report in coverage/
```

---

### Backend — Spring Boot `@SpringBootTest` + MockMvc

**7 integration test files** in `backend/src/test/java/com/sleepguardian/`:

| File | Coverage |
|---|---|
| `AuthIntegrationTests.java` | Login, JWT generation, invalid credentials |
| `AuthRegistrationIntegrationTests.java` | Register, duplicate email rejection |
| `PersonIntegrationTests.java` | Resident CRUD, face upload endpoint |
| `SleepSessionIntegrationTests.java` | Session start/stop, status transitions |
| `DailyReportIntegrationTests.java` | Daily sleep telemetry aggregation |
| `MonthlyReportIntegrationTests.java` | Monthly summary report endpoint |
| `AiIntegrationTests.java` | AI event ingestion and shared secret validation |

Run backend tests:
```bash
cd backend
mvn test
```

---

### AI Service — Python `unittest`

**2 test files** in `ai-service/tests/`:

| File | Coverage |
|---|---|
| `test_sleep_detector.py` | `SleepRuleEngine` state transitions (AWAKE → SLEEPING → RESTLESS), angle thresholds, bed overlap logic |
| `test_api_endpoints.py` | FastAPI endpoint integration — `/health`, `/register-face`, `/detect` |

Run AI service tests:
```bash
cd ai-service
pytest
# Run threat model validation scripts:
python model_testing/test_all_models.py
```

---

### Mobile App Flow Verification (CLI)

A Python integration script verifies backend mobile endpoints end-to-end:
```bash
python test_mobile_flow.py
```
*Validates `/api/mobile/health`, registers a dummy device, retrieves alerts, and dispatches test alerts.*

---

## 15. Troubleshooting Guide

| Symptom | Probable Cause | Diagnostic Command | Solution |
|---|---|---|---|
| **Backend fails on startup (`MongoSocketOpenException`)** | MongoDB is not running on port 27017 | `mongosh mongodb://localhost:27017` | Run `net start MongoDB` or start Docker container. |
| **Android App shows "Network Error" on login** | App is trying to access `localhost` instead of LAN IP | Check **Settings → Server Configuration** | Use your laptop's Wi-Fi IP (e.g. `http://10.226.179.36:8087`). |
| **Buzzer does not sound on mobile** | Device notification permissions denied | Android App Settings → Notifications | Enable notifications and sound permissions for SleepGuardian Alert. |
| **AI Service fails with `ModuleNotFoundError: cv2`** | Missing system dependencies for OpenCV | `python -c "import cv2"` | On Linux, install `libgl1` and `libglib2.0-0`. |
| **YOLO model error (`FileNotFoundError: yolo11n.pt`)** | Model weights missing | `dir yolo11n.pt` | Ensure `yolo11n.pt` is in `ai-service/` root. |
| **CORS Error in browser console** | Frontend origin blocked by Spring Boot | Inspect browser DevTools Network tab | Set `cors.allowed.origins=*` in `application.properties`. |
| **Live camera stream shows black screen** | IP camera RTSP feed offline or invalid URL | Test URL in VLC Player | Confirm phone/camera and PC are on the same Wi-Fi subnet. |

---

## 16. Local vs. Cloud Comparison

| Feature | Local Development | Cloud Production |
|---|---|---|
| **Spring Boot Host** | `localhost:8087` (LAN: `10.226.179.36:8087`) | `https://api.sleepguardian.yourdomain.com` |
| **AI Service Host** | `127.0.0.1:8000` | Cloud VM or Local Edge Gateway |
| **Web Dashboard** | Vite Dev Server (`localhost:5173`) | Vercel / Netlify / Nginx Container |
| **Database** | Local MongoDB (`localhost:27017`) | MongoDB Atlas Multi-Region Replica Set |
| **Android Connection** | Local Wi-Fi LAN IP | Production HTTPS Domain |
| **Push Notifications**| Firebase FCM via local credentials | Firebase FCM via cloud secret store |
| **Camera Feed Source**| Local IP Webcam app / RTSP / Video file | RTSP Stream / VPN Gateway / Edge Worker |

---

## 17. Maintenance & Health Monitoring

- **Spring Boot Health Probe**: `GET /api/health` — monitors service uptime and database connectivity.
- **FastAPI Health Probe**: `GET /health` — checks memory status of YOLO and InsightFace models.
- **Mobile Health Probe**: `GET /api/mobile/health` — verified by Android app before saving server URLs.
- **Database Backup**:
  ```bash
  mongodump --db=sleepguardian --out=./backups/$(date +%F)
  ```
- **Log Inspection**:
  - Backend: `backend_startup.log`
  - FastAPI: `ai-service/uvicorn.log`

---

## 18. Future Enhancements

The following capabilities represent planned roadmap milestones:
- [ ] **WebRTC Video Streaming**: Low-latency hardware-accelerated video streaming to replace MJPEG.
- [ ] **Vital Signs Estimation**: Non-contact optical heart rate and respiratory rate extraction from subtle facial skin color fluctuations (rPPG).
- [ ] **Dual-Sensor Audio Inference**: Continuous audio-based cough, wheeze, and respiratory distress classification.
- [ ] **Automated PDF Report Generation**: Export weekly sleep quality summaries with circadian rhythm scores.

---

## 19. Project Authors

- **Sanskar Sontakke** ([@sanskar0609](https://github.com/sanskar0609)) — Architecture, AI vision pipeline, backend integration, Capacitor mobile app.
- **SleepGuardian AI Team** — Collaborators and contributors.

---

## 20. License

- The root **SleepGuardian AI** codebase is maintained under an internal project license; see individual submodules for details.
- The **SleepGuardian Alert** mobile client located in `android_app/` is licensed under the [MIT License](android_app/LICENSE).

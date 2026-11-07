# SleepGuardian Alert — Cloud Architecture & Deployment Guide

This guide describes how to deploy the SleepGuardian system to cloud environments while preserving the local development workflow.

---

## 1. System Architecture: Local vs Cloud

```
[ AI Vision / CCTV / Mobile Stream ]
               │
               ▼
   [ FastAPI AI Service (:8000) ]
   (YOLOv11 Person & Threat Detection,
    Face Recognition, Sleep Rule Engine)
               │
               │ HTTP / JSON Events
               ▼
  [ Spring Boot Backend (:8087) ]
  (Auth, Alerts, MongoDB Persistence, FCM Dispatch)
         │                   │
         │ REST API          │ FCM Push Notifications
         ▼                   ▼
[ React Web Dashboard ]   [ Capacitor Android App ]
(Vercel / Nginx SPA)      (SleepGuardian Alert APK)
```

---

## 2. Environment Configuration Matrix

| Component | Local Development | Cloud / Production |
|---|---|---|
| **Frontend Base URL** | `http://localhost:5173` | `https://sleepguardian.yourdomain.com` |
| **Backend REST API** | `http://localhost:8087` (or LAN IP) | `https://api.sleepguardian.yourdomain.com` |
| **AI Microservice** | `http://127.0.0.1:8000` | `https://ai.sleepguardian.yourdomain.com` (or internal network) |
| **Database** | `mongodb://localhost:27017/sleepguardian` | `mongodb+srv://<user>:<pwd>@cluster.mongodb.net/sleepguardian` |
| **Mobile Android API** | `http://<LAN_IP>:8087` (e.g. `http://10.226.179.36:8087`) | `https://api.sleepguardian.yourdomain.com` |

---

## 3. Environment Variables Reference

### Spring Boot Backend (`backend`)
Configure via OS environment variables, container environment, or `application-prod.properties`:

| Variable | Description | Local Default | Production Example |
|---|---|---|---|
| `SERVER_PORT` / `PORT` | HTTP server binding port | `8087` | `8087` (or dynamically set by cloud host) |
| `SPRING_PROFILES_ACTIVE` | Active Spring profile | *(default)* | `prod` |
| `MONGODB_URI` | MongoDB connection URI | `mongodb://localhost:27017/sleepguardian` | `mongodb+srv://admin:secret@sg-cluster.mongodb.net/sleepguardian?retryWrites=true&w=majority` |
| `JWT_SECRET` | 256-bit secret key for signing tokens | `development-secret-change-me...` | `YOUR_SECURE_RANDOM_BASE64_KEY_AT_LEAST_32_BYTES` |
| `JWT_EXPIRATION` | Token validity in milliseconds | `86400000` (24h) | `86400000` |
| `AI_SERVICE_URL` | AI Service base URL | `http://127.0.0.1:8000` | `http://ai-service:8000` or `https://ai.yourdomain.com` |
| `AI_SERVICE_SECRET` | Shared key between backend & AI | `development-secret-key-change-me` | `YOUR_SECURE_SHARED_SERVICE_TOKEN` |
| `CORS_ALLOWED_ORIGINS` | Permitted browser origins | `*` | `https://sleepguardian.yourdomain.com` |
| `FIREBASE_CONFIG_PATH` | Path to service account JSON | `classpath:firebase-service-account.json` | `/etc/secrets/firebase-service-account.json` or `file:/app/firebase-key.json` |
| `MAIL_HOST` | SMTP server host | `smtp.gmail.com` | `smtp.sendgrid.net` or `smtp.gmail.com` |
| `MAIL_USERNAME` | SMTP account email | *(configured)* | `apikey` or `your-email@domain.com` |
| `MAIL_PASSWORD` | SMTP app password | *(configured)* | `YOUR_APP_PASSWORD_OR_API_KEY` |
| `ALERT_RECIPIENT_EMAIL`| Emergency email recipient | *(configured)* | `caretaker@yourdomain.com` |

### FastAPI AI Service (`ai-service`)
Configure via `.env` or container environment:

| Variable | Description | Local Default | Production Example |
|---|---|---|---|
| `HOST` | Interface to bind | `0.0.0.0` | `0.0.0.0` |
| `PORT` | Listening port | `8000` | `8000` |
| `APP_ENV` | Application environment | `development` | `production` |
| `DEBUG` | FastAPI debug mode | `true` | `false` |
| `BACKEND_EVENT_URL` | Backend event ingestion API | `http://127.0.0.1:8087/api/ai/events` | `http://backend:8087/api/ai/events` or `https://api.yourdomain.com/api/ai/events` |
| `BACKEND_SERVICE_KEY` | Secret key matching backend | `development-secret-key-change-me` | `YOUR_SECURE_SHARED_SERVICE_TOKEN` |
| `CORS_ORIGINS` | Permitted origins | `*` | `https://sleepguardian.yourdomain.com` |
| `YOLO_MODEL_PATH` | Model weights file | `yolo11n.pt` | `yolo11n.pt` |

### Frontend Web Dashboard (`frontend`)
Configure via `.env.production` during build:

| Variable | Description | Production Example |
|---|---|---|
| `VITE_APP_ENV` | Environment mode | `production` |
| `VITE_API_BASE_URL` | Public Spring Boot API | `https://api.yourdomain.com` |
| `VITE_AI_BASE_URL` | Public AI Service endpoint | `https://ai.yourdomain.com` |

---

## 4. Frontend Deployment (Static Hosting)

The frontend is a standard Vite React single-page application.

### Option A: Vercel / Netlify
1. Connect your GitHub repository to Vercel or Netlify.
2. Set **Root Directory** to `frontend`.
3. Set **Build Command** to `npm run build:prod`.
4. Set **Output Directory** to `dist`.
5. Add Environment Variables:
   - `VITE_APP_ENV=production`
   - `VITE_API_BASE_URL=https://api.yourdomain.com`
   - `VITE_AI_BASE_URL=https://ai.yourdomain.com`
6. For SPA client-side routing fallback, `vercel.json` or Netlify `_redirects` (`/* /index.html 200`) ensures all routes load smoothly.

### Option B: Docker + Nginx
```bash
cd frontend
docker build -t sleepguardian-frontend:latest .
docker run -p 80:80 sleepguardian-frontend:latest
```

---

## 5. Spring Boot Backend Deployment

### Option A: Managed Cloud (Render / Railway / AWS App Runner)
1. Set build environment to **Java 17**.
2. Build command: `mvn clean package -DskipTests` (in `backend/` directory).
3. Start command: `java -jar target/backend-0.0.1-SNAPSHOT.jar`.
4. Inject all environment variables (`MONGODB_URI`, `JWT_SECRET`, etc.) in the dashboard secrets manager.

### Option B: Docker Container
```bash
cd backend
docker build -t sleepguardian-backend:latest .
docker run -p 8087:8087 \
  -e MONGODB_URI="mongodb+srv://..." \
  -e JWT_SECRET="your-jwt-secret" \
  -e SPRING_PROFILES_ACTIVE="prod" \
  sleepguardian-backend:latest
```

### Health Check Endpoint
- Health check URL: `GET /api/health`
- Returns: `{ "success": true, "message": "Service is healthy", "data": { "status": "UP", "databaseConnected": true, "uptimeMs": ... } }`

---

## 6. FastAPI AI Service Deployment & Hardware Guidelines

### Compute & GPU Considerations
- **CCTV & RTSP Access:** CCTV cameras and IP streams typically reside on local private LAN networks. If deploying the AI service to cloud, cameras must be reachable either through:
  1. A site-to-site VPN or WireGuard tunnel connecting the cloud VM to the facility's camera LAN.
  2. Public RTSP streams secured with authentication and TLS.
  3. Video uploads or WebRTC relays.
- **Inference Hardware:**
  - **CPU-only:** Suitable for 1–2 video feeds at 5–10 FPS using lightweight `yolo11n.pt`.
  - **NVIDIA GPU (CUDA):** Recommended for 3+ simultaneous live CCTV streams with InsightFace and YOLOv11.

---

## 7. MongoDB Cloud Readiness (MongoDB Atlas)

1. **Create Atlas Cluster:**
   - Sign up at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
   - Create a free (M0) or dedicated cluster.
2. **Configure Security:**
   - Database User: Create a user with read/write access to the `sleepguardian` database.
   - Network Access / IP Whitelist: Add your backend's outbound public IP or `0.0.0.0/0` (secured with strong password).
3. **Connection String:**
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/sleepguardian?retryWrites=true&w=majority
   ```
4. **Backup & Restore:**
   ```bash
   # Export local database
   mongodump --db=sleepguardian --out=./mongo_backup

   # Restore into MongoDB Atlas
   mongorestore --uri="mongodb+srv://<username>:<password>@<cluster>.mongodb.net" ./mongo_backup
   ```

---

## 8. Firebase Cloud Messaging (FCM) Deployment

1. **Backend Credentials (Never Commit to Git):**
   - Download `service-account.json` from Firebase Console (`Project Settings` → `Service Accounts` → `Generate New Private Key`).
   - In cloud containers, mount the file securely or inject via an encrypted secret store:
     ```bash
     FIREBASE_CONFIG_PATH=/etc/secrets/firebase-service-account.json
     ```
   - If using cloud volumes, place the key at `/etc/secrets/firebase-service-account.json`.
2. **Android App Client:**
   - Place `google-services.json` inside `android_app/android/app/` during APK build.
   - `google-services.json` contains public client keys and project identifiers for Google Play Services; the server private key is never embedded in the client APK.

---

## 9. Android APK: Local vs Production Builds

### Switching Environments in the App
The SleepGuardian Alert APK features dynamic environment switching in **Settings → Server Configuration**:
- **Local Server (Wi-Fi LAN):** Connects to your workstation (`http://10.226.179.36:8087`).
- **Cloud Production:** Connects to deployed cloud backend with HTTPS (`https://api.yourdomain.com`).
- **Custom URL:** For staging, ngrok, or custom domain testing.

### Generating a Local Testing APK
```bash
cd android_app
# 1. Ensure .env.development has your Wi-Fi LAN IP
npm run build
npx cap copy android
cd android
.\gradlew.bat assembleRelease
```

### Generating a Production Cloud APK
```bash
cd android_app
# 1. Build with production environment mode
npm run build:prod
npx cap copy android
cd android
.\gradlew.bat assembleRelease
# Output is signed release APK ready for distribution
```

---

## 10. Unified Docker Compose Quickstart

To run the entire cloud architecture locally or on a cloud virtual machine:

```bash
# Clone the cloud-architecture branch
git clone -b cloud-architecture https://github.com/sanskar0609/sleep-guardian.git
cd sleep-guardian

# Start MongoDB, AI Service, Spring Boot Backend, and Frontend SPA
docker compose up -d --build

# Verify services
docker compose ps
curl http://localhost:8087/api/health
curl http://localhost:8000/health
```

# SleepGuardian AI Setup Guide

Reviewed 2026-11-19 against main `3114fbb`. Run commands from the repository root unless a `cd` command is shown. Cloud instructions below apply only to the separate cloud-architecture branch `3662388`; do not assume those files exist on main.

## November Additions

Main now includes `android_app/`, a React/Vite/Capacitor client, and English/Marathi/Hindi language resources on web and mobile. For mobile development, run `npm install` then `npm run dev` from `android_app/`. Native Android builds require the Android SDK/JDK/Gradle configuration and private Firebase configuration supplied outside source control; follow `android_app/README.md` and verify on a real device. Native FCM is not available in a plain browser. No successful device delivery is claimed by this setup guide.

For container deployment preparation, use [Cloud Architecture & Readiness](CLOUD_ARCHITECTURE.md) and the [branch deployment guide](https://github.com/sanskar0609/sleep-guardian/blob/3662388/CLOUD_DEPLOYMENT_GUIDE.md). In a clean checkout of that branch, `docker compose config --quiet` validates the Compose configuration; it does not build, start, deploy, or prove service health. Runtime deployment requires a separately approved environment, secret injection and acceptance checks.

## Prerequisites

- Python 3.11 or newer
- Java 17
- Maven available as `mvn` (the repository does not include a Maven wrapper)
- Node.js compatible with the installed Vite version and npm
- MongoDB reachable at `localhost:27017`, or set `MONGODB_URI`
- Git; Docker is optional if MongoDB is run in a container

## Start MongoDB

The backend defaults to `mongodb://localhost:27017/sleepguardian`. The repository has no Docker Compose file. One local option is:

```powershell
docker run -d --name sleepguardian-mongo -p 27017:27017 -v sleepguardian_mongo:/data/db mongo:7
```

If MongoDB is already installed locally, start its service instead. Confirm it is listening on port `27017` before starting the backend.

## Configure and Start the AI Service

```powershell
cd ai-service
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python run.py
```

The service listens on `http://127.0.0.1:8000`. API docs are at `http://127.0.0.1:8000/docs`; health check is `http://127.0.0.1:8000/health`.

## Start the Backend

In a second terminal:

```powershell
cd backend
mvn spring-boot:run
```

The API listens on port `8087`. The MongoDB URI, JWT secret, AI service URL/key, and timezone can be supplied through environment variables; see `backend/src/main/resources/application.properties` for names and development defaults.

## Start the Frontend

In a third terminal:

```powershell
cd frontend
npm install
npm run dev
```

Vite serves the UI at `http://localhost:5173`. The project also defines `npm run build` and `npm run lint`.

## Start All Services (Windows)

After MongoDB and prerequisites are ready, from the repository root:

```powershell
.\start_all.ps1
```

This script launches three new PowerShell windows for the backend, AI service, and frontend. It force-stops processes using ports `8000`, `8087`, and `5173` before starting, so check those ports first if they contain unrelated work.

## Start All Services (macOS/Linux)

```bash
chmod +x start_all.sh
./start_all.sh
```

The script checks MongoDB, starts each service, and writes backend/AI logs in the repository root. It also force-stops processes using the three application ports.

## Run Tests and Checks

From `ai-service` with its virtual environment active:

```bash
python -m pytest tests -q
```

From `backend`:

```bash
mvn test
```

From `frontend`:

```bash
npm run lint
npm run build
```

The October review did not have the complete application toolchain. The November audit does not claim a fresh full-system, model, device or cloud acceptance run. Check available tools before execution. Backend tests clear MongoDB collections in setup; use an isolated test database, never the active demo/production database. Current `pom.xml` does not establish an embedded MongoDB dependency, so do not assume tests are isolated automatically.

## Credential and Deployment Safety

The repository's backend `application.properties` currently contains a literal SMTP app password. Do not copy it into docs, tickets, or new configuration. Rotate that credential, remove it from source/history as appropriate, and inject mail settings through environment variables before sharing or deploying the repository. Track this work in [SG-83](https://megaproject-sleepguardian.atlassian.net/browse/SG-83).

Development defaults in `application.properties` are not production secrets. Set strong deployment-specific JWT and AI service keys, restrict network access, and use HTTPS for deployed services.
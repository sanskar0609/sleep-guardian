#!/bin/bash
# SleepGuardian AI - macOS / Linux Startup Script
# Boots up MongoDB check, Spring Boot backend, FastAPI AI Service, and React Frontend.

set -e

# Port definitions
PORT_AI=8000
PORT_BACKEND=8087
PORT_FRONTEND=5173

echo "=================================================="
echo "         Starting SleepGuardian AI System         "
echo "=================================================="

# Function to check and kill process on port
cleanup_port() {
    PORT=$1
    PID=$(lsof -ti :$PORT 2>/dev/null || true)
    if [ -n "$PID" ]; then
        echo "Releasing port $PORT (PID $PID)..."
        kill -9 $PID 2>/dev/null || true
    fi
}

# Cleanup existing ports
cleanup_port $PORT_AI
cleanup_port $PORT_BACKEND
cleanup_port $PORT_FRONTEND

# Set Java Home if JDK 23 or 17 exists
if [ -d "/Library/Java/JavaVirtualMachines/jdk-23.jdk/Contents/Home" ]; then
    export JAVA_HOME="/Library/Java/JavaVirtualMachines/jdk-23.jdk/Contents/Home"
fi

# 1. MongoDB check
echo "[1/4] Checking MongoDB connection on port 27017..."
if ! nc -z localhost 27017 2>/dev/null; then
    echo "⚠️  WARNING: MongoDB is not running on localhost:27017!"
    echo "    Please start MongoDB via Docker or brew before starting the backend:"
    echo "    Docker:  docker run -d --name sg-mongo -p 27017:27017 -v sg_mongo_data:/data/db mongo:latest"
    echo "    Brew:    brew services start mongodb-community"
    echo "    Continuing startup..."
fi

# 2. Start Backend
echo "[2/4] Starting Spring Boot Backend on port $PORT_BACKEND..."
(cd backend && mvn spring-boot:run) > backend_startup.log 2>&1 &
BACKEND_PID=$!
echo "Backend running with PID $BACKEND_PID (logs in backend_startup.log)"

# 3. Start AI Service
echo "[3/4] Starting FastAPI AI Service on port $PORT_AI..."
(cd ai-service && source venv/bin/activate && YOLO_CONFIG_DIR=/tmp/Ultralytics MPLCONFIGDIR=/tmp/matplotlib uvicorn app.main:app --host 127.0.0.1 --port $PORT_AI) > fastapi_startup.log 2>&1 &
AI_PID=$!
echo "AI Service running with PID $AI_PID (logs in fastapi_startup.log)"

# 4. Start Frontend
echo "[4/4] Starting React Frontend on port $PORT_FRONTEND..."
(cd frontend && npm run dev) &
FRONTEND_PID=$!

echo "=================================================="
echo "✅ All services initiated!"
echo "   - React Frontend: http://localhost:5173"
echo "   - Spring Boot API: http://localhost:8087"
echo "   - AI Service API: http://localhost:8000"
echo "   - Credentials: admin@example.com / admin123"
echo "Press Ctrl+C to stop all services."
echo "=================================================="

trap "echo 'Stopping all services...'; kill -9 $BACKEND_PID $AI_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT SIGTERM
wait


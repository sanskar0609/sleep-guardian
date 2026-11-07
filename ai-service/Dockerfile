# ==========================================================
# SleepGuardian AI Microservice - Production Dockerfile
# ==========================================================

FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for OpenCV, MediaPipe, FFmpeg and audio processing
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    ffmpeg \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy application source code and models
COPY app ./app
COPY yolo11n.pt ./yolo11n.pt

# Expose FastAPI default port
EXPOSE 8000

ENV HOST="0.0.0.0"
ENV PORT=8000
ENV PYTHONUNBUFFERED=1

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:8000/health || exit 1

CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

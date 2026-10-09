# Live Android Camera Integration

This module allows integrating a live physical Android mobile phone over Wi-Fi as an endpoint IP camera for the SleepGuardian AI demonstration.

### Setup Instructions

1. **Install an Android IP-camera application.** 
   Search for applications such as "IP Webcam" on the Google Play Store and install it on your smartphone.
   
2. **Ensure Network Isolation.**
   Connect both your Android phone and the laptop/server running SleepGuardian to the exact same local Wi-Fi network.

3. **Start the camera server.**
   Open the Android IP Webcam application, configure your video resolution/MJPEG formats, and press **'Start Server'**.

4. **Find the phone's IP address.**
   The app will automatically display a local IP (e.g., `http://192.168.1.105:8080`). Note this down. You will need to attach `/video` at the end of the URL for the strict MJPEG data feed bypassing the web GUI.

5. **Set `ANDROID_CAMERA_URL`.**
   In this directory, duplicate `.env.example`, rename it to `.env`, and assign the variable appropriately.
   ```env
   ANDROID_CAMERA_URL=http://192.168.1.105:8080/video
   ```

6. **Run the Test Script.**
   Navigate the terminal securely inside the virtual environment holding `opencv-python` and launch the integration test:
   ```bash
   python test_camera.py
   ```
   *The script executes cleanly generating an OpenCV window detailing the Live perspective rendering local FPS strings natively. Conclude viewing via `Q`.*

### FastAPI Integration Architecture
The Stream is seamlessly wired into the primary `ai-service` utilizing the `CameraManager` abstraction. This enables background Thread-loops parsing MJPEG video alongside YOLO detection.

**Start the Inference:**
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/live-camera/start" \
     -H "Content-Type: application/json" \
     -d '{"url": "http://192.168.1.105:8080/video"}'
```

**Monitor Operational Metrics:**
```bash
curl -X GET "http://127.0.0.1:8000/api/v1/live-camera/status"
```

**Halt the Inference Thread Manually:**
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/live-camera/stop"
```

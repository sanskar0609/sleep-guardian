package com.sleepguardian.service;

import com.sleepguardian.ai.client.AiServiceClient;
import com.sleepguardian.ai.dto.AiCameraStatusResponse;
import com.sleepguardian.ai.dto.AiResponse;
import com.sleepguardian.entity.Camera;
import com.sleepguardian.exception.ResourceNotFoundException;
import com.sleepguardian.repository.CameraRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.Instant;

@Service
public class CameraService {

    @Autowired
    private CameraRepository cameraRepository;

    @Autowired
    private AiServiceClient aiServiceClient;

    public Camera getOrCreateCamera(String cameraId, String source) {
        return cameraRepository.findById(cameraId)
                .orElseGet(() -> {
                    Camera cam = new Camera();
                    cam.setId(cameraId);
                    cam.setName("Camera " + cameraId);
                    cam.setSource(source != null ? source : "videos/test1.mp4");
                    cam.setStatus("UNKNOWN");
                    cam.setCreatedAt(Instant.now());
                    cam.setUpdatedAt(Instant.now());
                    return cameraRepository.save(cam);
                });
    }

    public AiResponse startCamera(String cameraId, String source) {
        Camera camera = getOrCreateCamera(cameraId, source);
        if (source != null && !source.trim().isEmpty()) {
            camera.setSource(source);
        }
        camera.setStatus("STARTING");
        camera.setUpdatedAt(Instant.now());
        cameraRepository.save(camera);

        try {
            AiResponse response = aiServiceClient.startCamera(cameraId, camera.getSource());
            if (response != null && response.isSuccess()) {
                camera.setStatus("ONLINE");
            } else {
                camera.setStatus("OFFLINE");
            }
            camera.setUpdatedAt(Instant.now());
            cameraRepository.save(camera);
            return response;
        } catch (Exception e) {
            camera.setStatus("OFFLINE");
            camera.setUpdatedAt(Instant.now());
            cameraRepository.save(camera);
            throw e;
        }
    }

    public AiResponse stopCamera(String cameraId) {
        Camera camera = cameraRepository.findById(cameraId)
                .orElseThrow(() -> new ResourceNotFoundException("Camera not found: " + cameraId));
        camera.setStatus("STOPPING");
        camera.setUpdatedAt(Instant.now());
        cameraRepository.save(camera);

        try {
            AiResponse response = aiServiceClient.stopCamera(cameraId);
            camera.setStatus("OFFLINE");
            camera.setUpdatedAt(Instant.now());
            cameraRepository.save(camera);
            return response;
        } catch (Exception e) {
            camera.setStatus("OFFLINE");
            camera.setUpdatedAt(Instant.now());
            cameraRepository.save(camera);
            throw e;
        }
    }

    public AiCameraStatusResponse getAiCameraStatus(String cameraId) {
        return aiServiceClient.getCameraStatus(cameraId);
    }

    public java.util.List<Camera> getAllCameras() {
        return cameraRepository.findAll();
    }
}

package com.sleepguardian.controller;

import com.sleepguardian.ai.dto.AiCameraStatusResponse;
import com.sleepguardian.ai.dto.AiResponse;
import com.sleepguardian.dto.ApiResponse;
import com.sleepguardian.service.CameraService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/cameras")
@PreAuthorize("hasAnyRole('ADMIN', 'CARETAKER')")
public class CameraController {

    @Autowired
    private CameraService cameraService;

    @PostMapping("/{cameraId}/start")
    public ResponseEntity<ApiResponse<AiResponse>> startCamera(
            @PathVariable String cameraId,
            @RequestBody(required = false) Map<String, String> body
    ) {
        String source = body != null ? body.get("source") : null;
        AiResponse response = cameraService.startCamera(cameraId, source);
        return ResponseEntity.ok(new ApiResponse<>(true, "Camera started", response));
    }

    @PostMapping("/{cameraId}/stop")
    public ResponseEntity<ApiResponse<AiResponse>> stopCamera(@PathVariable String cameraId) {
        AiResponse response = cameraService.stopCamera(cameraId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Camera stopped", response));
    }

    @GetMapping("/{cameraId}/ai-status")
    public ResponseEntity<ApiResponse<AiCameraStatusResponse>> getAiCameraStatus(@PathVariable String cameraId) {
        AiCameraStatusResponse response = cameraService.getAiCameraStatus(cameraId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Fetched camera status", response));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<java.util.List<com.sleepguardian.entity.Camera>>> getAllCameras() {
        java.util.List<com.sleepguardian.entity.Camera> response = cameraService.getAllCameras();
        return ResponseEntity.ok(new ApiResponse<>(true, "Fetched all cameras", response));
    }
}

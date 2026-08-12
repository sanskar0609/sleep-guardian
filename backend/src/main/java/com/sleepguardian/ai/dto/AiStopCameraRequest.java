package com.sleepguardian.ai.dto;

public class AiStopCameraRequest {
    private String camera_id;

    public AiStopCameraRequest() {}

    public AiStopCameraRequest(String camera_id) {
        this.camera_id = camera_id;
    }

    public String getCamera_id() {
        return camera_id;
    }

    public void setCamera_id(String camera_id) {
        this.camera_id = camera_id;
    }
}

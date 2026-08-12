package com.sleepguardian.ai.dto;

public class AiStartCameraRequest {
    private String camera_id;
    private String source;

    public AiStartCameraRequest() {}

    public AiStartCameraRequest(String camera_id, String source) {
        this.camera_id = camera_id;
        this.source = source;
    }

    public String getCamera_id() {
        return camera_id;
    }

    public void setCamera_id(String camera_id) {
        this.camera_id = camera_id;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }
}

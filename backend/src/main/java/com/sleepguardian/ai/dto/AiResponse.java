package com.sleepguardian.ai.dto;

public class AiResponse {
    private boolean success;
    private String message;
    private String camera_id;
    private String status;

    public AiResponse() {}

    public AiResponse(boolean success, String message, String camera_id, String status) {
        this.success = success;
        this.message = message;
        this.camera_id = camera_id;
        this.status = status;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getCamera_id() {
        return camera_id;
    }

    public void setCamera_id(String camera_id) {
        this.camera_id = camera_id;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}

package com.sleepguardian.ai.dto;

public class AiCameraStatusResponse {
    private String camera_id;
    private String status;
    private double fps;
    private int frame_count;

    public AiCameraStatusResponse() {}

    public AiCameraStatusResponse(String camera_id, String status, double fps, int frame_count) {
        this.camera_id = camera_id;
        this.status = status;
        this.fps = fps;
        this.frame_count = frame_count;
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

    public double getFps() {
        return fps;
    }

    public void setFps(double fps) {
        this.fps = fps;
    }

    public int getFrame_count() {
        return frame_count;
    }

    public void setFrame_count(int frame_count) {
        this.frame_count = frame_count;
    }
}

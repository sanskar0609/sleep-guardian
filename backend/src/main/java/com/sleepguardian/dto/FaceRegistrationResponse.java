package com.sleepguardian.dto;

public class FaceRegistrationResponse {
    private boolean success;
    private String message;
    private String faceRegistrationStatus;
    private int faceImageCount;

    public FaceRegistrationResponse() {}

    public FaceRegistrationResponse(boolean success, String message, String faceRegistrationStatus, int faceImageCount) {
        this.success = success;
        this.message = message;
        this.faceRegistrationStatus = faceRegistrationStatus;
        this.faceImageCount = faceImageCount;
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

    public String getFaceRegistrationStatus() {
        return faceRegistrationStatus;
    }

    public void setFaceRegistrationStatus(String faceRegistrationStatus) {
        this.faceRegistrationStatus = faceRegistrationStatus;
    }

    public int getFaceImageCount() {
        return faceImageCount;
    }

    public void setFaceImageCount(int faceImageCount) {
        this.faceImageCount = faceImageCount;
    }
}

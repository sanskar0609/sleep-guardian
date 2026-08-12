package com.sleepguardian.event.dto;

public class AiEventResponse {
    private boolean success;
    private String message;
    private boolean duplicate;

    public AiEventResponse() {}

    public AiEventResponse(boolean success, String message, boolean duplicate) {
        this.success = success;
        this.message = message;
        this.duplicate = duplicate;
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

    public boolean isDuplicate() {
        return duplicate;
    }

    public void setDuplicate(boolean duplicate) {
        this.duplicate = duplicate;
    }
}

package com.sleepguardian.dto;

import java.time.Instant;

public class MobileAlertDto {
    private String id;
    private String type;
    private String title;
    private String message;
    private String severity;
    private String status;
    private String cameraId;
    private String personId;
    private String personName;
    private String assignedCaretakerId;
    private String assignedCaretakerName;
    private Instant createdAt;

    public MobileAlertDto() {}

    public MobileAlertDto(String id, String type, String title, String message, String severity, String status, String cameraId, String personId, String personName, Instant createdAt) {
        this(id, type, title, message, severity, status, cameraId, personId, personName, null, null, createdAt);
    }

    public MobileAlertDto(String id, String type, String title, String message, String severity, String status, String cameraId, String personId, String personName, String assignedCaretakerId, String assignedCaretakerName, Instant createdAt) {
        this.id = id;
        this.type = type;
        this.title = title;
        this.message = message;
        this.severity = severity;
        this.status = status;
        this.cameraId = cameraId;
        this.personId = personId;
        this.personName = personName;
        this.assignedCaretakerId = assignedCaretakerId;
        this.assignedCaretakerName = assignedCaretakerName;
        this.createdAt = createdAt;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getSeverity() {
        return severity;
    }

    public void setSeverity(String severity) {
        this.severity = severity;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getCameraId() {
        return cameraId;
    }

    public void setCameraId(String cameraId) {
        this.cameraId = cameraId;
    }

    public String getPersonId() {
        return personId;
    }

    public void setPersonId(String personId) {
        this.personId = personId;
    }

    public String getPersonName() {
        return personName;
    }

    public void setPersonName(String personName) {
        this.personName = personName;
    }

    public String getAssignedCaretakerId() {
        return assignedCaretakerId;
    }

    public void setAssignedCaretakerId(String assignedCaretakerId) {
        this.assignedCaretakerId = assignedCaretakerId;
    }

    public String getAssignedCaretakerName() {
        return assignedCaretakerName;
    }

    public void setAssignedCaretakerName(String assignedCaretakerName) {
        this.assignedCaretakerName = assignedCaretakerName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}


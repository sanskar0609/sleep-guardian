package com.sleepguardian.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Document(collection = "alerts")
public class Alert {
    @Id
    private String id;
    private String type; // UNKNOWN_PERSON, CAMERA_OFFLINE
    private String personId;
    private String cameraId;
    private String eventId;
    private String message;
    private String status; // OPEN, CLOSED
    private Instant createdAt;

    public Alert() {}

    public Alert(String id, String type, String personId, String cameraId, String eventId, 
                 String message, String status, Instant createdAt) {
        this.id = id;
        this.type = type;
        this.personId = personId;
        this.cameraId = cameraId;
        this.eventId = eventId;
        this.message = message;
        this.status = status;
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

    public String getPersonId() {
        return personId;
    }

    public void setPersonId(String personId) {
        this.personId = personId;
    }

    public String getCameraId() {
        return cameraId;
    }

    public void setCameraId(String cameraId) {
        this.cameraId = cameraId;
    }

    public String getEventId() {
        return eventId;
    }

    public void setEventId(String eventId) {
        this.eventId = eventId;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}

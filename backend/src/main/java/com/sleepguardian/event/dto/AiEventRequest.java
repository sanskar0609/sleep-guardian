package com.sleepguardian.event.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.Map;

public class AiEventRequest {

    @NotBlank(message = "eventId is required")
    private String eventId;

    @NotBlank(message = "eventType is required")
    private String eventType;

    @NotNull(message = "timestamp is required")
    private Instant timestamp;

    @NotBlank(message = "cameraId is required")
    private String cameraId;

    private String personId;
    private String trackId;
    private Map<String, Object> metadata;

    public AiEventRequest() {}

    public AiEventRequest(String eventId, String eventType, Instant timestamp, String cameraId, 
                          String personId, String trackId, Map<String, Object> metadata) {
        this.eventId = eventId;
        this.eventType = eventType;
        this.timestamp = timestamp;
        this.cameraId = cameraId;
        this.personId = personId;
        this.trackId = trackId;
        this.metadata = metadata;
    }

    public String getEventId() {
        return eventId;
    }

    public void setEventId(String eventId) {
        this.eventId = eventId;
    }

    public String getEventType() {
        return eventType;
    }

    public void setEventType(String eventType) {
        this.eventType = eventType;
    }

    public Instant getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(Instant timestamp) {
        this.timestamp = timestamp;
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

    public String getTrackId() {
        return trackId;
    }

    public void setTrackId(String trackId) {
        this.trackId = trackId;
    }

    public Map<String, Object> getMetadata() {
        return metadata;
    }

    public void setMetadata(Map<String, Object> metadata) {
        this.metadata = metadata;
    }
}

package com.sleepguardian.event.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;
import java.time.Instant;
import java.util.Map;

@Document(collection = "ai_events")
public class AiEvent {
    @Id
    private String id;

    @Indexed(unique = true)
    private String eventId;

    @Indexed
    private String eventType; // maps to value from AiEventType

    @Indexed
    private Instant timestamp;

    @Indexed
    private String cameraId;

    @Indexed
    private String personId;

    private String trackId;
    private Map<String, Object> metadata;
    private boolean processed;
    private Instant createdAt;

    public AiEvent() {}

    public AiEvent(String id, String eventId, String eventType, Instant timestamp, String cameraId, 
                   String personId, String trackId, Map<String, Object> metadata, boolean processed, Instant createdAt) {
        this.id = id;
        this.eventId = eventId;
        this.eventType = eventType;
        this.timestamp = timestamp;
        this.cameraId = cameraId;
        this.personId = personId;
        this.trackId = trackId;
        this.metadata = metadata;
        this.processed = processed;
        this.createdAt = createdAt;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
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

    public boolean isProcessed() {
        return processed;
    }

    public void setProcessed(boolean processed) {
        this.processed = processed;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}

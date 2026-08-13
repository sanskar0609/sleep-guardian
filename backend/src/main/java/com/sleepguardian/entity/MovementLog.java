package com.sleepguardian.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import java.time.Instant;

@Document(collection = "movement_logs")
@CompoundIndex(name = "session_timestamp_idx", def = "{'sleepSessionId': 1, 'timestamp': 1}")
public class MovementLog {
    @Id
    private String id;

    @Indexed(unique = true)
    private String eventId;

    @Indexed
    private String personId;

    @Indexed
    private String cameraId;

    @Indexed
    private String sleepSessionId;

    @Indexed
    private Instant timestamp;

    private Double movementScore;
    private String movementType;
    private Double durationSeconds;
    private Instant createdAt;

    public MovementLog() {}

    public MovementLog(String id, String eventId, String personId, String cameraId, String sleepSessionId, 
                       Instant timestamp, Double movementScore, String movementType, Double durationSeconds, Instant createdAt) {
        this.id = id;
        this.eventId = eventId;
        this.personId = personId;
        this.cameraId = cameraId;
        this.sleepSessionId = sleepSessionId;
        this.timestamp = timestamp;
        this.movementScore = movementScore;
        this.movementType = movementType;
        this.durationSeconds = durationSeconds;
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

    public String getSleepSessionId() {
        return sleepSessionId;
    }

    public void setSleepSessionId(String sleepSessionId) {
        this.sleepSessionId = sleepSessionId;
    }

    public Instant getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(Instant timestamp) {
        this.timestamp = timestamp;
    }

    public Double getMovementScore() {
        return movementScore;
    }

    public void setMovementScore(Double movementScore) {
        this.movementScore = movementScore;
    }

    public String getMovementType() {
        return movementType;
    }

    public void setMovementType(String movementType) {
        this.movementType = movementType;
    }

    public Double getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(Double durationSeconds) {
        this.durationSeconds = durationSeconds;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}

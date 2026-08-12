package com.sleepguardian.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;
import java.time.Instant;

@Document(collection = "sleep_sessions")
public class SleepSession {
    @Id
    private String id;

    @Indexed
    private String personId;

    @Indexed
    private String cameraId;

    private Instant sleepStart;
    private Instant wakeTime;
    private Long durationSeconds;
    private String status; // ACTIVE, COMPLETED
    private Instant createdAt;
    private Instant updatedAt;

    public SleepSession() {}

    public SleepSession(String id, String personId, String cameraId, Instant sleepStart, 
                        Instant wakeTime, Long durationSeconds, String status, 
                        Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.personId = personId;
        this.cameraId = cameraId;
        this.sleepStart = sleepStart;
        this.wakeTime = wakeTime;
        this.durationSeconds = durationSeconds;
        this.status = status;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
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

    public Instant getSleepStart() {
        return sleepStart;
    }

    public void setSleepStart(Instant sleepStart) {
        this.sleepStart = sleepStart;
    }

    public Instant getWakeTime() {
        return wakeTime;
    }

    public void setWakeTime(Instant wakeTime) {
        this.wakeTime = wakeTime;
    }

    public Long getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(Long durationSeconds) {
        this.durationSeconds = durationSeconds;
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

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}

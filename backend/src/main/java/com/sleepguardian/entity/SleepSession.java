package com.sleepguardian.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import java.time.Instant;

@Document(collection = "sleep_sessions")
@CompoundIndex(name = "person_status_idx", def = "{'personId': 1, 'status': 1}")
public class SleepSession {
    @Id
    private String id;

    @Indexed
    private String personId;

    @Indexed
    private String cameraId;

    @Indexed
    private Instant sleepStart;
    
    private Instant wakeTime;
    private Long durationSeconds;

    @Indexed
    private String status; // IN_PROGRESS, COMPLETED

    private String sourceEventId;
    private String wakeEventId;

    private Integer interruptionCount = 0;

    private Instant createdAt;
    private Instant updatedAt;

    public SleepSession() {}

    public SleepSession(String id, String personId, String cameraId, Instant sleepStart, 
                        Instant wakeTime, Long durationSeconds, String status, 
                        String sourceEventId, String wakeEventId, Integer interruptionCount, Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.personId = personId;
        this.cameraId = cameraId;
        this.sleepStart = sleepStart;
        this.wakeTime = wakeTime;
        this.durationSeconds = durationSeconds;
        this.status = status;
        this.sourceEventId = sourceEventId;
        this.wakeEventId = wakeEventId;
        this.interruptionCount = interruptionCount != null ? interruptionCount : 0;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public SleepSession(String id, String personId, String cameraId, Instant sleepStart, 
                        Instant wakeTime, Long durationSeconds, String status, 
                        String sourceEventId, String wakeEventId, Instant createdAt, Instant updatedAt) {
        this(id, personId, cameraId, sleepStart, wakeTime, durationSeconds, status, sourceEventId, wakeEventId, 0, createdAt, updatedAt);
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

    public String getSourceEventId() {
        return sourceEventId;
    }

    public void setSourceEventId(String sourceEventId) {
        this.sourceEventId = sourceEventId;
    }

    public String getWakeEventId() {
        return wakeEventId;
    }

    public void setWakeEventId(String wakeEventId) {
        this.wakeEventId = wakeEventId;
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

    public Integer getInterruptionCount() {
        return interruptionCount;
    }

    public void setInterruptionCount(Integer interruptionCount) {
        this.interruptionCount = interruptionCount;
    }
}

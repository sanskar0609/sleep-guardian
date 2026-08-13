package com.sleepguardian.dto;

import java.time.Instant;

public class SleepSessionResponse {
    private String id;
    private String personId;
    private String cameraId;
    private Instant sleepStart;
    private Instant wakeTime;
    private Long durationSeconds;
    private String status;
    private Integer interruptionCount;
    private Instant createdAt;
    private Instant updatedAt;

    public SleepSessionResponse() {}

    public SleepSessionResponse(String id, String personId, String cameraId, Instant sleepStart, 
                                Instant wakeTime, Long durationSeconds, String status, Integer interruptionCount,
                                Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.personId = personId;
        this.cameraId = cameraId;
        this.sleepStart = sleepStart;
        this.wakeTime = wakeTime;
        this.durationSeconds = durationSeconds;
        this.status = status;
        this.interruptionCount = interruptionCount;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public SleepSessionResponse(String id, String personId, String cameraId, Instant sleepStart, 
                                Instant wakeTime, Long durationSeconds, String status, 
                                Instant createdAt, Instant updatedAt) {
        this(id, personId, cameraId, sleepStart, wakeTime, durationSeconds, status, 0, createdAt, updatedAt);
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

    public Integer getInterruptionCount() {
        return interruptionCount;
    }

    public void setInterruptionCount(Integer interruptionCount) {
        this.interruptionCount = interruptionCount;
    }
}

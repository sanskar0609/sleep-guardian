package com.sleepguardian.dto;

import java.time.Instant;

public class MovementSummaryResponse {
    private String sleepSessionId;
    private long totalMovements;
    private long interruptionCount;
    private Double averageMovementScore;
    private Double maximumMovementScore;
    private Instant firstMovementTime;
    private Instant lastMovementTime;

    public MovementSummaryResponse() {}

    public MovementSummaryResponse(String sleepSessionId, long totalMovements, long interruptionCount, 
                                   Double averageMovementScore, Double maximumMovementScore, 
                                   Instant firstMovementTime, Instant lastMovementTime) {
        this.sleepSessionId = sleepSessionId;
        this.totalMovements = totalMovements;
        this.interruptionCount = interruptionCount;
        this.averageMovementScore = averageMovementScore;
        this.maximumMovementScore = maximumMovementScore;
        this.firstMovementTime = firstMovementTime;
        this.lastMovementTime = lastMovementTime;
    }

    public String getSleepSessionId() {
        return sleepSessionId;
    }

    public void setSleepSessionId(String sleepSessionId) {
        this.sleepSessionId = sleepSessionId;
    }

    public long getTotalMovements() {
        return totalMovements;
    }

    public void setTotalMovements(long totalMovements) {
        this.totalMovements = totalMovements;
    }

    public long getInterruptionCount() {
        return interruptionCount;
    }

    public void setInterruptionCount(long interruptionCount) {
        this.interruptionCount = interruptionCount;
    }

    public Double getAverageMovementScore() {
        return averageMovementScore;
    }

    public void setAverageMovementScore(Double averageMovementScore) {
        this.averageMovementScore = averageMovementScore;
    }

    public Double getMaximumMovementScore() {
        return maximumMovementScore;
    }

    public void setMaximumMovementScore(Double maximumMovementScore) {
        this.maximumMovementScore = maximumMovementScore;
    }

    public Instant getFirstMovementTime() {
        return firstMovementTime;
    }

    public void setFirstMovementTime(Instant firstMovementTime) {
        this.firstMovementTime = firstMovementTime;
    }

    public Instant getLastMovementTime() {
        return lastMovementTime;
    }

    public void setLastMovementTime(Instant lastMovementTime) {
        this.lastMovementTime = lastMovementTime;
    }
}

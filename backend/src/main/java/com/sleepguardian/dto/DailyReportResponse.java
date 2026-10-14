package com.sleepguardian.dto;

import java.time.Instant;

public class DailyReportResponse {
    private String id;
    private String personId;
    private String date;
    private Long durationMinutes;
    private Long interruptions;
    private Double movementAvg;
    private Double efficiencyPct;
    private Long awakeMinutes;
    private Instant createdAt;
    private Instant updatedAt;

    public DailyReportResponse() {}

    public DailyReportResponse(String id, String personId, String date, Long durationMinutes, Long interruptions, 
                               Double movementAvg, Double efficiencyPct, Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.personId = personId;
        this.date = date;
        this.durationMinutes = durationMinutes;
        this.interruptions = interruptions;
        this.movementAvg = movementAvg;
        this.efficiencyPct = efficiencyPct;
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

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public Long getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Long durationMinutes) {
        this.durationMinutes = durationMinutes;
    }

    public Long getInterruptions() {
        return interruptions;
    }

    public void setInterruptions(Long interruptions) {
        this.interruptions = interruptions;
    }

    public Double getMovementAvg() {
        return movementAvg;
    }

    public void setMovementAvg(Double movementAvg) {
        this.movementAvg = movementAvg;
    }

    public Double getEfficiencyPct() {
        return efficiencyPct;
    }

    public void setEfficiencyPct(Double efficiencyPct) {
        this.efficiencyPct = efficiencyPct;
    }

    public Long getAwakeMinutes() {
        if (awakeMinutes != null) {
            return awakeMinutes;
        }
        return durationMinutes != null ? Math.max(0L, 1440L - durationMinutes) : 1440L;
    }

    public void setAwakeMinutes(Long awakeMinutes) {
        this.awakeMinutes = awakeMinutes;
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

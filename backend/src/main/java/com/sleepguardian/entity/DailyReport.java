package com.sleepguardian.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import java.time.Instant;

@Document(collection = "daily_reports")
@CompoundIndex(name = "person_date_unique_idx", def = "{'personId': 1, 'date': 1}", unique = true)
public class DailyReport {
    @Id
    private String id;

    @Indexed
    private String personId;

    @Indexed
    private String date; // Format: YYYY-MM-DD

    private Long durationMinutes;
    private Long interruptions;
    private Double movementAvg;
    private Double efficiencyPct;
    private Instant createdAt;
    private Instant updatedAt;

    public DailyReport() {}

    public DailyReport(String id, String personId, String date, Long durationMinutes, Long interruptions, 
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

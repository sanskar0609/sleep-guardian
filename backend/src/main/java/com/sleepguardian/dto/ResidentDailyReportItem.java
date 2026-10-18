package com.sleepguardian.dto;

public class ResidentDailyReportItem {
    private String personId;
    private String personName;
    private String room;
    private String bed;
    private Long durationMinutes;
    private Long awakeMinutes;
    private Long interruptions;
    private Double movementAvg;
    private Double efficiencyPct;
    private boolean hasData;

    public ResidentDailyReportItem() {}

    public ResidentDailyReportItem(String personId, String personName, String room, String bed, 
                                   Long durationMinutes, Long awakeMinutes, Long interruptions, 
                                   Double movementAvg, Double efficiencyPct, boolean hasData) {
        this.personId = personId;
        this.personName = personName;
        this.room = room;
        this.bed = bed;
        this.durationMinutes = durationMinutes;
        this.awakeMinutes = awakeMinutes;
        this.interruptions = interruptions;
        this.movementAvg = movementAvg;
        this.efficiencyPct = efficiencyPct;
        this.hasData = hasData;
    }

    public String getPersonId() {
        return personId;
    }

    public void setPersonId(String personId) {
        this.personId = personId;
    }

    public String getPersonName() {
        return personName;
    }

    public void setPersonName(String personName) {
        this.personName = personName;
    }

    public String getRoom() {
        return room;
    }

    public void setRoom(String room) {
        this.room = room;
    }

    public String getBed() {
        return bed;
    }

    public void setBed(String bed) {
        this.bed = bed;
    }

    public Long getDurationMinutes() {
        return durationMinutes;
    }

    public void setDurationMinutes(Long durationMinutes) {
        this.durationMinutes = durationMinutes;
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

    public boolean isHasData() {
        return hasData;
    }

    public void setHasData(boolean hasData) {
        this.hasData = hasData;
    }
}


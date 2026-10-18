package com.sleepguardian.dto;

public class ResidentMonthlySummaryItem {
    private String personId;
    private String personName;
    private String room;
    private String bed;
    private int daysWithSleepData;
    private Double averageSleepMinutes;
    private Double averageAwakeMinutes;
    private Long maximumSleepMinutes;
    private Long minimumSleepMinutes;
    private String averageSleepTime;
    private String averageWakeTime;
    private Double averageInterruptions;
    private Double averageMovement;
    private Double averageEfficiencyPct;
    private String trend;

    public ResidentMonthlySummaryItem() {}

    public ResidentMonthlySummaryItem(String personId, String personName, String room, String bed, 
                                      int daysWithSleepData, Double averageSleepMinutes, 
                                      Long maximumSleepMinutes, Long minimumSleepMinutes, 
                                      String averageSleepTime, String averageWakeTime, 
                                      Double averageInterruptions, Double averageMovement, 
                                      Double averageEfficiencyPct, String trend) {
        this.personId = personId;
        this.personName = personName;
        this.room = room;
        this.bed = bed;
        this.daysWithSleepData = daysWithSleepData;
        this.averageSleepMinutes = averageSleepMinutes;
        this.maximumSleepMinutes = maximumSleepMinutes;
        this.minimumSleepMinutes = minimumSleepMinutes;
        this.averageSleepTime = averageSleepTime;
        this.averageWakeTime = averageWakeTime;
        this.averageInterruptions = averageInterruptions;
        this.averageMovement = averageMovement;
        this.averageEfficiencyPct = averageEfficiencyPct;
        this.trend = trend;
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

    public int getDaysWithSleepData() {
        return daysWithSleepData;
    }

    public void setDaysWithSleepData(int daysWithSleepData) {
        this.daysWithSleepData = daysWithSleepData;
    }

    public Double getAverageSleepMinutes() {
        return averageSleepMinutes;
    }

    public void setAverageSleepMinutes(Double averageSleepMinutes) {
        this.averageSleepMinutes = averageSleepMinutes;
    }

    public Double getAverageAwakeMinutes() {
        if (averageAwakeMinutes != null) {
            return averageAwakeMinutes;
        }
        return averageSleepMinutes != null ? Math.max(0.0, 1440.0 - averageSleepMinutes) : 1440.0;
    }

    public void setAverageAwakeMinutes(Double averageAwakeMinutes) {
        this.averageAwakeMinutes = averageAwakeMinutes;
    }

    public Long getMaximumSleepMinutes() {
        return maximumSleepMinutes;
    }

    public void setMaximumSleepMinutes(Long maximumSleepMinutes) {
        this.maximumSleepMinutes = maximumSleepMinutes;
    }

    public Long getMinimumSleepMinutes() {
        return minimumSleepMinutes;
    }

    public void setMinimumSleepMinutes(Long minimumSleepMinutes) {
        this.minimumSleepMinutes = minimumSleepMinutes;
    }

    public String getAverageSleepTime() {
        return averageSleepTime;
    }

    public void setAverageSleepTime(String averageSleepTime) {
        this.averageSleepTime = averageSleepTime;
    }

    public String getAverageWakeTime() {
        return averageWakeTime;
    }

    public void setAverageWakeTime(String averageWakeTime) {
        this.averageWakeTime = averageWakeTime;
    }

    public Double getAverageInterruptions() {
        return averageInterruptions;
    }

    public void setAverageInterruptions(Double averageInterruptions) {
        this.averageInterruptions = averageInterruptions;
    }

    public Double getAverageMovement() {
        return averageMovement;
    }

    public void setAverageMovement(Double averageMovement) {
        this.averageMovement = averageMovement;
    }

    public Double getAverageEfficiencyPct() {
        return averageEfficiencyPct;
    }

    public void setAverageEfficiencyPct(Double averageEfficiencyPct) {
        this.averageEfficiencyPct = averageEfficiencyPct;
    }

    public String getTrend() {
        return trend;
    }

    public void setTrend(String trend) {
        this.trend = trend;
    }
}


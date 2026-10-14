package com.sleepguardian.dto;

public class MonthlyReportResponse {
    private String personId;
    private Integer year;
    private Integer month;
    private String monthName;
    private Integer daysWithSleepData;
    private Double averageSleepMinutes;
    private Long maximumSleepMinutes;
    private Long minimumSleepMinutes;
    private String averageSleepTime;
    private String averageWakeTime;
    private Double averageInterruptions;
    private Double averageMovement;
    private Double averageEfficiencyPct;
    private String trend;
    private Double averageAwakeMinutes;

    public MonthlyReportResponse() {}

    public MonthlyReportResponse(String personId, Integer year, Integer month, String monthName, Integer daysWithSleepData, 
                                 Double averageSleepMinutes, Long maximumSleepMinutes, Long minimumSleepMinutes, 
                                 String averageSleepTime, String averageWakeTime, Double averageInterruptions, 
                                 Double averageMovement, Double averageEfficiencyPct, String trend) {
        this.personId = personId;
        this.year = year;
        this.month = month;
        this.monthName = monthName;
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

    public Integer getYear() {
        return year;
    }

    public void setYear(Integer year) {
        this.year = year;
    }

    public Integer getMonth() {
        return month;
    }

    public void setMonth(Integer month) {
        this.month = month;
    }

    public String getMonthName() {
        return monthName;
    }

    public void setMonthName(String monthName) {
        this.monthName = monthName;
    }

    public Integer getDaysWithSleepData() {
        return daysWithSleepData;
    }

    public void setDaysWithSleepData(Integer daysWithSleepData) {
        this.daysWithSleepData = daysWithSleepData;
    }

    public Double getAverageSleepMinutes() {
        return averageSleepMinutes;
    }

    public void setAverageSleepMinutes(Double averageSleepMinutes) {
        this.averageSleepMinutes = averageSleepMinutes;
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

    public Double getAverageAwakeMinutes() {
        if (averageAwakeMinutes != null) {
            return averageAwakeMinutes;
        }
        return averageSleepMinutes != null ? Math.max(0.0, 1440.0 - averageSleepMinutes) : 1440.0;
    }

    public void setAverageAwakeMinutes(Double averageAwakeMinutes) {
        this.averageAwakeMinutes = averageAwakeMinutes;
    }
}

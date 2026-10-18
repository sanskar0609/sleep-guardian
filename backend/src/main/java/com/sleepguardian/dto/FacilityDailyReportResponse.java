package com.sleepguardian.dto;

import java.util.ArrayList;
import java.util.List;

public class FacilityDailyReportResponse {
    private String date;
    private int totalResidents;
    private int monitoredResidents;
    private Double averageSleepMinutes;
    private Double averageAwakeMinutes;
    private Double averageEfficiencyPct;
    private Long totalInterruptions;
    private List<ResidentDailyReportItem> residents = new ArrayList<>();

    public FacilityDailyReportResponse() {}

    public FacilityDailyReportResponse(String date, int totalResidents, int monitoredResidents, 
                                       Double averageSleepMinutes, Double averageAwakeMinutes, 
                                       Double averageEfficiencyPct, Long totalInterruptions, 
                                       List<ResidentDailyReportItem> residents) {
        this.date = date;
        this.totalResidents = totalResidents;
        this.monitoredResidents = monitoredResidents;
        this.averageSleepMinutes = averageSleepMinutes;
        this.averageAwakeMinutes = averageAwakeMinutes;
        this.averageEfficiencyPct = averageEfficiencyPct;
        this.totalInterruptions = totalInterruptions;
        this.residents = residents != null ? residents : new ArrayList<>();
    }

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public int getTotalResidents() {
        return totalResidents;
    }

    public void setTotalResidents(int totalResidents) {
        this.totalResidents = totalResidents;
    }

    public int getMonitoredResidents() {
        return monitoredResidents;
    }

    public void setMonitoredResidents(int monitoredResidents) {
        this.monitoredResidents = monitoredResidents;
    }

    public Double getAverageSleepMinutes() {
        return averageSleepMinutes;
    }

    public void setAverageSleepMinutes(Double averageSleepMinutes) {
        this.averageSleepMinutes = averageSleepMinutes;
    }

    public Double getAverageAwakeMinutes() {
        return averageAwakeMinutes;
    }

    public void setAverageAwakeMinutes(Double averageAwakeMinutes) {
        this.averageAwakeMinutes = averageAwakeMinutes;
    }

    public Double getAverageEfficiencyPct() {
        return averageEfficiencyPct;
    }

    public void setAverageEfficiencyPct(Double averageEfficiencyPct) {
        this.averageEfficiencyPct = averageEfficiencyPct;
    }

    public Long getTotalInterruptions() {
        return totalInterruptions;
    }

    public void setTotalInterruptions(Long totalInterruptions) {
        this.totalInterruptions = totalInterruptions;
    }

    public List<ResidentDailyReportItem> getResidents() {
        return residents;
    }

    public void setResidents(List<ResidentDailyReportItem> residents) {
        this.residents = residents;
    }
}


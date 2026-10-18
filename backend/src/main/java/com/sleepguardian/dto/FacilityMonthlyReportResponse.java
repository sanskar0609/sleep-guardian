package com.sleepguardian.dto;

import java.util.ArrayList;
import java.util.List;

public class FacilityMonthlyReportResponse {
    private int year;
    private int month;
    private String monthName;
    private int totalResidents;
    private int activeResidents;
    private Double averageSleepMinutes;
    private Double averageAwakeMinutes;
    private Double averageEfficiencyPct;
    private List<ResidentMonthlySummaryItem> residents = new ArrayList<>();

    public FacilityMonthlyReportResponse() {}

    public FacilityMonthlyReportResponse(int year, int month, String monthName, int totalResidents, 
                                         int activeResidents, Double averageSleepMinutes, 
                                         Double averageAwakeMinutes, Double averageEfficiencyPct, 
                                         List<ResidentMonthlySummaryItem> residents) {
        this.year = year;
        this.month = month;
        this.monthName = monthName;
        this.totalResidents = totalResidents;
        this.activeResidents = activeResidents;
        this.averageSleepMinutes = averageSleepMinutes;
        this.averageAwakeMinutes = averageAwakeMinutes;
        this.averageEfficiencyPct = averageEfficiencyPct;
        this.residents = residents != null ? residents : new ArrayList<>();
    }

    public int getYear() {
        return year;
    }

    public void setYear(int year) {
        this.year = year;
    }

    public int getMonth() {
        return month;
    }

    public void setMonth(int month) {
        this.month = month;
    }

    public String getMonthName() {
        return monthName;
    }

    public void setMonthName(String monthName) {
        this.monthName = monthName;
    }

    public int getTotalResidents() {
        return totalResidents;
    }

    public void setTotalResidents(int totalResidents) {
        this.totalResidents = totalResidents;
    }

    public int getActiveResidents() {
        return activeResidents;
    }

    public void setActiveResidents(int activeResidents) {
        this.activeResidents = activeResidents;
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

    public List<ResidentMonthlySummaryItem> getResidents() {
        return residents;
    }

    public void setResidents(List<ResidentMonthlySummaryItem> residents) {
        this.residents = residents;
    }
}


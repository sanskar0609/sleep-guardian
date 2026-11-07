package com.sleepguardian.dto;

public class ManageAlertRequest {
    private String assignedCaretakerId;
    private String assignedCaretakerName;
    private String severity; // CRITICAL, WARNING, GENERAL
    private String status;   // ACTIVE, ACKNOWLEDGED, RESOLVED

    public ManageAlertRequest() {}

    public ManageAlertRequest(String assignedCaretakerId, String assignedCaretakerName, String severity, String status) {
        this.assignedCaretakerId = assignedCaretakerId;
        this.assignedCaretakerName = assignedCaretakerName;
        this.severity = severity;
        this.status = status;
    }

    public String getAssignedCaretakerId() {
        return assignedCaretakerId;
    }

    public void setAssignedCaretakerId(String assignedCaretakerId) {
        this.assignedCaretakerId = assignedCaretakerId;
    }

    public String getAssignedCaretakerName() {
        return assignedCaretakerName;
    }

    public void setAssignedCaretakerName(String assignedCaretakerName) {
        this.assignedCaretakerName = assignedCaretakerName;
    }

    public String getSeverity() {
        return severity;
    }

    public void setSeverity(String severity) {
        this.severity = severity;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}

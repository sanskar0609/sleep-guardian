package com.sleepguardian.dto;

public class DeviceRegistrationRequest {
    private String fcmToken;
    private String deviceName;
    private String platform = "android";
    private String environment = "LOCAL";

    public DeviceRegistrationRequest() {}

    public DeviceRegistrationRequest(String fcmToken, String deviceName, String platform, String environment) {
        this.fcmToken = fcmToken;
        this.deviceName = deviceName;
        this.platform = platform;
        this.environment = environment;
    }

    public String getFcmToken() {
        return fcmToken;
    }

    public void setFcmToken(String fcmToken) {
        this.fcmToken = fcmToken;
    }

    public String getDeviceName() {
        return deviceName;
    }

    public void setDeviceName(String deviceName) {
        this.deviceName = deviceName;
    }

    public String getPlatform() {
        return platform;
    }

    public void setPlatform(String platform) {
        this.platform = platform;
    }

    public String getEnvironment() {
        return environment;
    }

    public void setEnvironment(String environment) {
        this.environment = environment;
    }
}


package com.sleepguardian.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "device_tokens")
public class DeviceToken {
    @Id
    private String id;

    private String userId;

    private String userEmail;

    private String userRole;

    @Indexed(unique = true)
    private String fcmToken;

    private String deviceName;

    private String platform; // "android", "ios"

    private String environment; // "LOCAL", "PROD"

    private Instant updatedAt;

    private boolean active = true;

    public DeviceToken() {}

    public DeviceToken(String userId, String userEmail, String userRole, String fcmToken, String deviceName, String platform, String environment) {
        this.userId = userId;
        this.userEmail = userEmail;
        this.userRole = userRole;
        this.fcmToken = fcmToken;
        this.deviceName = deviceName;
        this.platform = platform;
        this.environment = environment;
        this.updatedAt = Instant.now();
        this.active = true;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getUserEmail() {
        return userEmail;
    }

    public void setUserEmail(String userEmail) {
        this.userEmail = userEmail;
    }

    public String getUserRole() {
        return userRole;
    }

    public void setUserRole(String userRole) {
        this.userRole = userRole;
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

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}


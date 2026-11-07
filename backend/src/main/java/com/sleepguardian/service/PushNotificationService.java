package com.sleepguardian.service;

import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.*;
import com.sleepguardian.entity.Alert;
import com.sleepguardian.entity.DeviceToken;
import com.sleepguardian.entity.SafetyEvent;
import com.sleepguardian.repository.DeviceTokenRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Service
public class PushNotificationService {

    private static final Logger log = LoggerFactory.getLogger(PushNotificationService.class);

    @Autowired
    private DeviceTokenRepository deviceTokenRepository;

    public void registerDeviceToken(String userId, String email, String role, String fcmToken, String deviceName, String platform, String environment) {
        if (fcmToken == null || fcmToken.trim().isEmpty()) {
            return;
        }

        DeviceToken token = deviceTokenRepository.findByFcmToken(fcmToken)
                .orElse(new DeviceToken());

        token.setUserId(userId);
        token.setUserEmail(email);
        token.setUserRole(role);
        token.setFcmToken(fcmToken);
        token.setDeviceName(deviceName != null ? deviceName : "Android Device");
        token.setPlatform(platform != null ? platform : "android");
        token.setEnvironment(environment != null ? environment : "LOCAL");
        token.setActive(true);
        token.setUpdatedAt(Instant.now());

        deviceTokenRepository.save(token);
        log.info("Registered FCM token for user: {} (Device: {})", email, token.getDeviceName());
    }

    public void unregisterDeviceToken(String fcmToken) {
        if (fcmToken == null) return;
        deviceTokenRepository.findByFcmToken(fcmToken).ifPresent(token -> {
            token.setActive(false);
            deviceTokenRepository.save(token);
            log.info("Deactivated FCM token: {}", fcmToken);
        });
    }

    public void sendSafetyEventNotification(SafetyEvent event) {
        String severity = "CRITICAL";
        String channelId = "CRITICAL_ALERTS";
        String title = "🚨 " + event.getEventType() + " DETECTED!";
        double confidence = event.getConfidence() != null ? event.getConfidence() : 0.0;
        String body = String.format("Camera %s detected %s (Confidence: %.0f%%)",
                event.getCameraId() != null ? event.getCameraId() : "Unknown",
                event.getObjectType() != null ? event.getObjectType() : event.getEventType(),
                confidence * 100);

        sendPushNotification(title, body, severity, channelId, event.getEventType(), event.getId(), 
                event.getCameraId() != null ? String.valueOf(event.getCameraId()) : "");
    }

    public void sendAlertNotification(Alert alert) {
        String severity = "HIGH";
        String channelId = "CRITICAL_ALERTS";
        String type = alert.getType() != null ? alert.getType().toUpperCase() : "ALERT";

        if (type.contains("FALL") || type.contains("FIGHT") || type.contains("WEAPON") || type.contains("PISTOL") || type.contains("KNIFE")) {
            severity = "CRITICAL";
            channelId = "CRITICAL_ALERTS";
        } else if (type.contains("UNKNOWN") || type.contains("SHOUT")) {
            severity = "WARNING";
            channelId = "WARNING_ALERTS";
        } else {
            severity = "INFO";
            channelId = "GENERAL_ALERTS";
        }

        String title = (severity.equals("CRITICAL") ? "🚨 " : "⚠️ ") + type + " ALERT";
        String body = alert.getMessage() != null ? alert.getMessage() : "Alert on camera " + alert.getCameraId();

        sendPushNotification(title, body, severity, channelId, type, alert.getId(), alert.getCameraId());
    }

    public int sendPushNotification(String title, String body, String severity, String channelId, String alertType, String alertId, String cameraId) {
        List<DeviceToken> activeTokens = deviceTokenRepository.findAllByActiveTrue();
        return sendToTokens(activeTokens, title, body, severity, channelId, alertType, alertId, cameraId);
    }

    public int sendPushNotificationToUser(String userId, String title, String body, String severity, String channelId, String alertType, String alertId, String cameraId) {
        if (userId == null || userId.trim().isEmpty()) {
            return 0;
        }
        List<DeviceToken> userTokens = deviceTokenRepository.findByUserIdAndActiveTrue(userId);
        if (userTokens.isEmpty()) {
            log.info("No active device tokens found for target user ID: {}", userId);
            return 0;
        }
        return sendToTokens(userTokens, title, body, severity, channelId, alertType, alertId, cameraId);
    }

    private int sendToTokens(List<DeviceToken> tokens, String title, String body, String severity, String channelId, String alertType, String alertId, String cameraId) {
        if (FirebaseApp.getApps().isEmpty()) {
            log.warn("FirebaseApp is not initialized; skipping push notification dispatch.");
            return 0;
        }

        if (tokens == null || tokens.isEmpty()) {
            log.info("No tokens provided for push notifications.");
            return 0;
        }

        int successCount = 0;
        List<String> invalidTokens = new ArrayList<>();

        for (DeviceToken dt : tokens) {
            try {
                Message message = Message.builder()
                        .setToken(dt.getFcmToken())
                        .setNotification(Notification.builder()
                                .setTitle(title)
                                .setBody(body)
                                .build())
                        .putData("type", "SLEEPGUARDIAN_ALERT")
                        .putData("alertId", alertId != null ? alertId : "")
                        .putData("alertType", alertType != null ? alertType : "")
                        .putData("severity", severity != null ? severity : "CRITICAL")
                        .putData("channelId", channelId != null ? channelId : "CRITICAL_ALERTS")
                        .putData("title", title)
                        .putData("body", body)
                        .putData("cameraId", cameraId != null ? cameraId : "")
                        .putData("timestamp", Instant.now().toString())
                        .setAndroidConfig(AndroidConfig.builder()
                                .setPriority(AndroidConfig.Priority.HIGH)
                                .setNotification(AndroidNotification.builder()
                                        .setChannelId(channelId != null ? channelId : "CRITICAL_ALERTS")
                                        .setSound(channelId != null && channelId.equals("CRITICAL_ALERTS") ? "alarm_critical" : "default")
                                        .setDefaultVibrateTimings(true)
                                        .setPriority(AndroidNotification.Priority.MAX)
                                        .build())
                                .build())
                        .build();

                String response = FirebaseMessaging.getInstance().send(message);
                log.info("Successfully dispatched FCM message to token: {} (Message ID: {})", dt.getFcmToken(), response);
                successCount++;
            } catch (FirebaseMessagingException e) {
                log.error("Failed to send FCM to token: {}: {}", dt.getFcmToken(), e.getMessagingErrorCode());
                if (e.getMessagingErrorCode() == MessagingErrorCode.UNREGISTERED ||
                    e.getMessagingErrorCode() == MessagingErrorCode.INVALID_ARGUMENT) {
                    invalidTokens.add(dt.getFcmToken());
                }
            } catch (Exception e) {
                log.error("Unexpected error sending FCM message to token: {}: {}", dt.getFcmToken(), e.getMessage());
            }
        }

        // Clean up invalid tokens
        for (String invalidToken : invalidTokens) {
            deviceTokenRepository.deleteByFcmToken(invalidToken);
            log.info("Removed invalid device token: {}", invalidToken);
        }

        return successCount;
    }
}

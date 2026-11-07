package com.sleepguardian.controller;

import com.sleepguardian.dto.ApiResponse;
import com.sleepguardian.dto.DeviceRegistrationRequest;
import com.sleepguardian.dto.ManageAlertRequest;
import com.sleepguardian.dto.MobileAlertDto;
import com.sleepguardian.entity.Alert;
import com.sleepguardian.entity.Person;
import com.sleepguardian.entity.User;
import com.sleepguardian.repository.AlertRepository;
import com.sleepguardian.repository.PersonRepository;
import com.sleepguardian.repository.UserRepository;
import com.sleepguardian.service.AlertService;
import com.sleepguardian.service.PushNotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/mobile")
public class MobileDeviceController {

    private static final Logger log = LoggerFactory.getLogger(MobileDeviceController.class);

    @Autowired
    private PushNotificationService pushNotificationService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AlertRepository alertRepository;

    @Autowired
    private AlertService alertService;

    @Autowired
    private PersonRepository personRepository;

    @GetMapping("/health")
    public ResponseEntity<ApiResponse<Map<String, Object>>> healthCheck() {
        Map<String, Object> data = new HashMap<>();
        data.put("status", "UP");
        data.put("service", "SleepGuardian Alert API");
        data.put("timestamp", Instant.now().toString());
        return ResponseEntity.ok(new ApiResponse<>(true, "SleepGuardian Mobile API is reachable", data));
    }

    @PostMapping("/devices/register")
    public ResponseEntity<ApiResponse<String>> registerDevice(@RequestBody DeviceRegistrationRequest request) {
        String email = null;
        try {
            Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
            if (principal instanceof String) {
                email = (String) principal;
            }
        } catch (Exception ignored) {}

        String userId = "anonymous";
        String role = "CARETAKER";

        if (email != null && !email.equals("anonymousUser")) {
            Optional<User> userOpt = userRepository.findByEmail(email);
            if (userOpt.isPresent()) {
                userId = userOpt.get().getId();
                role = userOpt.get().getRole();
            }
        } else {
            email = "caretaker@sleepguardian.local";
        }

        pushNotificationService.registerDeviceToken(
                userId,
                email,
                role,
                request.getFcmToken(),
                request.getDeviceName(),
                request.getPlatform(),
                request.getEnvironment()
        );

        return ResponseEntity.ok(new ApiResponse<>(true, "Device token registered successfully", request.getFcmToken()));
    }

    @PostMapping("/devices/unregister")
    public ResponseEntity<ApiResponse<Void>> unregisterDevice(@RequestParam String fcmToken) {
        pushNotificationService.unregisterDeviceToken(fcmToken);
        return ResponseEntity.ok(new ApiResponse<>(true, "Device token unregistered successfully", null));
    }

    @GetMapping("/alerts")
    public ResponseEntity<ApiResponse<List<MobileAlertDto>>> getMobileAlerts() {
        List<Alert> alerts = alertRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
        List<MobileAlertDto> dtos = alerts.stream().map(this::toDto).collect(Collectors.toList());
        return ResponseEntity.ok(new ApiResponse<>(true, "Alerts fetched successfully", dtos));
    }

    @GetMapping("/alerts/active")
    public ResponseEntity<ApiResponse<List<MobileAlertDto>>> getActiveAlerts() {
        List<Alert> alerts = alertRepository.findByStatusIgnoreCase("OPEN", Sort.by(Sort.Direction.DESC, "createdAt"));
        List<MobileAlertDto> dtos = alerts.stream().map(this::toDto).collect(Collectors.toList());
        return ResponseEntity.ok(new ApiResponse<>(true, "Active alerts fetched successfully", dtos));
    }

    @PostMapping("/alerts/{id}/acknowledge")
    public ResponseEntity<ApiResponse<MobileAlertDto>> acknowledgeAlert(@PathVariable String id) {
        Alert updated = alertService.updateAlertStatus(id, "ACKNOWLEDGED");
        return ResponseEntity.ok(new ApiResponse<>(true, "Alert acknowledged", toDto(updated)));
    }

    @PostMapping("/alerts/{id}/resolve")
    public ResponseEntity<ApiResponse<MobileAlertDto>> resolveAlert(@PathVariable String id) {
        Alert updated = alertService.updateAlertStatus(id, "RESOLVED");
        return ResponseEntity.ok(new ApiResponse<>(true, "Alert marked as resolved", toDto(updated)));
    }

    @GetMapping("/caretakers")
    public ResponseEntity<ApiResponse<List<Map<String, String>>>> getCaretakers() {
        List<User> caretakers = userRepository.findByRoleIgnoreCase("CARETAKER");
        List<Map<String, String>> result = caretakers.stream().map(u -> {
            Map<String, String> map = new HashMap<>();
            map.put("id", u.getId());
            map.put("name", u.getName());
            map.put("email", u.getEmail());
            return map;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(new ApiResponse<>(true, "Caretakers fetched successfully", result));
    }

    @PutMapping("/alerts/{id}/manage")
    public ResponseEntity<ApiResponse<MobileAlertDto>> manageAlert(
            @PathVariable String id,
            @RequestBody ManageAlertRequest request) {
        Alert alert = alertRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Alert not found with id: " + id));

        boolean caretakerChanged = false;
        if (request.getAssignedCaretakerId() != null) {
            if (!Objects.equals(alert.getAssignedCaretakerId(), request.getAssignedCaretakerId())) {
                caretakerChanged = true;
            }
            alert.setAssignedCaretakerId(request.getAssignedCaretakerId());
        }
        if (request.getAssignedCaretakerName() != null) {
            alert.setAssignedCaretakerName(request.getAssignedCaretakerName());
        }
        if (request.getSeverity() != null && !request.getSeverity().trim().isEmpty()) {
            alert.setSeverity(request.getSeverity().trim().toUpperCase());
        }
        if (request.getStatus() != null && !request.getStatus().trim().isEmpty()) {
            alert.setStatus(request.getStatus().trim().toUpperCase());
        }

        Alert saved = alertRepository.save(alert);
        log.info("Alert {} updated by admin: severity={}, status={}, assignedCaretaker={}",
                saved.getId(), saved.getSeverity(), saved.getStatus(), saved.getAssignedCaretakerName());

        // Targeted FCM notification to the assigned caretaker
        if (caretakerChanged && saved.getAssignedCaretakerId() != null && !saved.getAssignedCaretakerId().trim().isEmpty()) {
            try {
                String sev = saved.getSeverity() != null ? saved.getSeverity() : "CRITICAL";
                String channelId = "CRITICAL".equalsIgnoreCase(sev) ? "CRITICAL_ALERTS" : "WARNING_ALERTS";
                String title = "📌 Alert Assigned: " + (saved.getType() != null ? saved.getType() : "INCIDENT");
                String body = (saved.getMessage() != null ? saved.getMessage() : "You have been assigned to handle this alert.") 
                        + " [Severity: " + sev + "]";
                pushNotificationService.sendPushNotificationToUser(
                        saved.getAssignedCaretakerId(),
                        title,
                        body,
                        sev,
                        channelId,
                        saved.getType(),
                        saved.getId(),
                        saved.getCameraId()
                );
                log.info("Dispatched targeted assignment FCM push to caretaker {}", saved.getAssignedCaretakerId());
            } catch (Exception e) {
                log.error("Failed to dispatch assignment FCM push: {}", e.getMessage());
            }
        }

        return ResponseEntity.ok(new ApiResponse<>(true, "Alert updated successfully", toDto(saved)));
    }

    @PostMapping("/test-push")
    public ResponseEntity<ApiResponse<Map<String, Object>>> sendTestPush(
            @RequestParam(defaultValue = "TEST ALARM") String type,
            @RequestParam(defaultValue = "CRITICAL") String severity) {
        
        String title = "🚨 SleepGuardian Test: " + type;
        String body = "This is a live test notification from SleepGuardian AI to verify alarm and vibration.";
        String channelId = severity.equalsIgnoreCase("CRITICAL") ? "CRITICAL_ALERTS" : "WARNING_ALERTS";
        
        int sent = pushNotificationService.sendPushNotification(
                title,
                body,
                severity,
                channelId,
                type,
                "test-" + System.currentTimeMillis(),
                "CAM-TEST-01"
        );

        Map<String, Object> result = new HashMap<>();
        result.put("dispatchedCount", sent);
        result.put("severity", severity);
        result.put("channelId", channelId);

        return ResponseEntity.ok(new ApiResponse<>(true, "Test push notification sent to " + sent + " devices", result));
    }

    private MobileAlertDto toDto(Alert alert) {
        String type = alert.getType() != null ? alert.getType().toUpperCase() : "GENERAL";
        String severity = "INFO";
        if (alert.getSeverity() != null && !alert.getSeverity().trim().isEmpty()) {
            severity = alert.getSeverity().trim().toUpperCase();
        } else if (type.contains("FALL") || type.contains("FIGHT") || type.contains("WEAPON") || type.contains("PISTOL") || type.contains("KNIFE")) {
            severity = "CRITICAL";
        } else if (type.contains("UNKNOWN") || type.contains("SHOUT") || type.contains("OFFLINE")) {
            severity = "WARNING";
        }

        String personName = null;
        if (alert.getPersonId() != null && !alert.getPersonId().trim().isEmpty()) {
            personName = personRepository.findById(alert.getPersonId())
                    .or(() -> personRepository.findByAiPersonId(alert.getPersonId()))
                    .map(Person::getName)
                    .orElse(alert.getPersonId());
        }

        String title = (severity.equals("CRITICAL") ? "🚨 " : "⚠️ ") + type.replace('_', ' ');

        return new MobileAlertDto(
                alert.getId(),
                type,
                title,
                alert.getMessage(),
                severity,
                alert.getStatus() != null ? alert.getStatus() : "OPEN",
                alert.getCameraId(),
                alert.getPersonId(),
                personName,
                alert.getAssignedCaretakerId(),
                alert.getAssignedCaretakerName(),
                alert.getCreatedAt() != null ? alert.getCreatedAt() : Instant.now()
        );
    }
}


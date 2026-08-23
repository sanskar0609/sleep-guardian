package com.sleepguardian.controller;

import com.sleepguardian.dto.ApiResponse;
import com.sleepguardian.entity.Alert;
import com.sleepguardian.service.AlertService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/alerts")
@PreAuthorize("hasAnyRole('ADMIN', 'CARETAKER')")
public class AlertController {

    @Autowired
    private AlertService alertService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Alert>>> getAllAlerts() {
        List<Alert> alerts = alertService.getAllAlerts();
        return ResponseEntity.ok(new ApiResponse<>(true, "Fetched all alerts", alerts));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<ApiResponse<Alert>> updateAlertStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        String status = body.get("status");
        Alert alert = alertService.updateAlertStatus(id, status);
        return ResponseEntity.ok(new ApiResponse<>(true, "Alert status updated", alert));
    }
}

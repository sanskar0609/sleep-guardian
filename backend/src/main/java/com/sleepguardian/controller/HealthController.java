package com.sleepguardian.controller;

import com.sleepguardian.dto.ApiResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.lang.management.ManagementFactory;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HealthController {

    @Autowired(required = false)
    private MongoTemplate mongoTemplate;

    @Value("${spring.profiles.active:default}")
    private String activeProfile;

    @GetMapping("/health")
    public ResponseEntity<ApiResponse<Map<String, Object>>> checkHealth() {
        Map<String, Object> details = new HashMap<>();
        details.put("service", "SleepGuardian Spring Boot Backend");
        details.put("status", "UP");
        details.put("timestamp", Instant.now().toString());
        details.put("profile", activeProfile);
        details.put("uptimeMs", ManagementFactory.getRuntimeMXBean().getUptime());

        boolean dbConnected = false;
        try {
            if (mongoTemplate != null) {
                mongoTemplate.getDb().runCommand(new org.bson.Document("ping", 1));
                dbConnected = true;
            }
        } catch (Exception ex) {
            dbConnected = false;
            details.put("dbError", ex.getMessage());
        }
        details.put("databaseConnected", dbConnected);

        return ResponseEntity.ok(new ApiResponse<>(true, "Service is healthy", details));
    }
}

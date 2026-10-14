package com.sleepguardian.controller;

import com.sleepguardian.dto.SafetyEventRequest;
import com.sleepguardian.entity.SafetyEvent;
import com.sleepguardian.service.SafetyEventService;
import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/safety/events")
@CrossOrigin(origins = "*") // Allows AI service flexibility
public class SafetyEventController {

    private final SafetyEventService safetyEventService;
    
    public SafetyEventController(SafetyEventService safetyEventService) {
        this.safetyEventService = safetyEventService;
    }

    @PostMapping
    public ResponseEntity<?> createEvent(@Valid @RequestBody SafetyEventRequest request) {
        try {
            SafetyEvent createdEvent = safetyEventService.createEvent(request);
            if (createdEvent == null) {
                return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY).body("Unsupported event/object type.");
            }
            return new ResponseEntity<>(createdEvent, HttpStatus.CREATED);
        } catch (IllegalStateException e) {
            // Cooldown hit
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(e.getMessage());
        }
    }

    @GetMapping
    public ResponseEntity<List<SafetyEvent>> getAllEvents() {
        return ResponseEntity.ok(safetyEventService.getAllEvents());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getEventById(@PathVariable String id) {
        try {
            return ResponseEntity.ok(safetyEventService.getEventById(id));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateEventStatus(@PathVariable String id, @RequestBody java.util.Map<String, String> body) {
        String status = body != null && body.containsKey("status") ? body.get("status") : "RESOLVED";
        try {
            return ResponseEntity.ok(safetyEventService.updateStatus(id, status));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(e.getMessage());
        }
    }
}

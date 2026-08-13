package com.sleepguardian.controller;

import com.sleepguardian.dto.ApiResponse;
import com.sleepguardian.dto.MovementLogResponse;
import com.sleepguardian.dto.MovementSummaryResponse;
import com.sleepguardian.entity.SleepSession;
import com.sleepguardian.exception.ResourceNotFoundException;
import com.sleepguardian.repository.SleepSessionRepository;
import com.sleepguardian.service.MovementLogService;
import com.sleepguardian.service.SleepSessionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN', 'CARETAKER')")
public class MovementLogController {

    @Autowired
    private MovementLogService movementLogService;

    @Autowired
    private SleepSessionService sleepSessionService;

    @Autowired
    private SleepSessionRepository sleepSessionRepository;

    @GetMapping("/sleep-sessions/{sessionId}/movements")
    public ResponseEntity<ApiResponse<List<MovementLogResponse>>> getSessionMovements(@PathVariable String sessionId) {
        SleepSession session = sleepSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Sleep session not found with ID: " + sessionId));

        sleepSessionService.verifyPersonAccess(session.getPersonId());

        List<MovementLogResponse> response = movementLogService.getMovementsForSession(sessionId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Session movements retrieved successfully", response));
    }

    @GetMapping("/persons/{personId}/movements")
    public ResponseEntity<ApiResponse<List<MovementLogResponse>>> getPersonMovements(@PathVariable String personId) {
        sleepSessionService.verifyPersonAccess(personId);

        List<MovementLogResponse> response = movementLogService.getMovementsForPerson(personId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Person movements retrieved successfully", response));
    }

    @GetMapping("/sleep-sessions/{sessionId}/movement-summary")
    public ResponseEntity<ApiResponse<MovementSummaryResponse>> getSessionMovementSummary(@PathVariable String sessionId) {
        SleepSession session = sleepSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Sleep session not found with ID: " + sessionId));

        sleepSessionService.verifyPersonAccess(session.getPersonId());

        MovementSummaryResponse response = movementLogService.getMovementSummary(sessionId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Session movement summary retrieved successfully", response));
    }
}

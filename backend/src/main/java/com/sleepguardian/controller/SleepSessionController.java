package com.sleepguardian.controller;

import com.sleepguardian.dto.ApiResponse;
import com.sleepguardian.dto.SleepSessionResponse;
import com.sleepguardian.service.SleepSessionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN', 'CARETAKER')")
public class SleepSessionController {

    @Autowired
    private SleepSessionService sleepSessionService;

    @GetMapping("/sleep-sessions/{id}")
    public ResponseEntity<ApiResponse<SleepSessionResponse>> getSleepSession(@PathVariable String id) {
        SleepSessionResponse response = sleepSessionService.getSession(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Sleep session retrieved successfully", response));
    }

    @GetMapping("/persons/{personId}/sleep-sessions")
    public ResponseEntity<ApiResponse<List<SleepSessionResponse>>> getPersonSleepSessions(@PathVariable String personId) {
        List<SleepSessionResponse> response = sleepSessionService.getPersonSessions(personId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Sleep sessions retrieved successfully", response));
    }
}

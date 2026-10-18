package com.sleepguardian.controller;

import com.sleepguardian.dto.*;
import com.sleepguardian.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/send-otp")
    public ResponseEntity<ApiResponse<Void>> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        ApiResponse<Void> response = authService.sendRegistrationOtp(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        ApiResponse<AuthResponse> response = authService.register(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        ApiResponse<AuthResponse> response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> me() {
        String email = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        ApiResponse<UserResponse> response = authService.getUserByEmail(email);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin-test")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> adminTest() {
        return ResponseEntity.ok(new ApiResponse<>(true, "Access granted to admin", "ADMIN_OK"));
    }

    @GetMapping("/caretaker-test")
    @PreAuthorize("hasRole('CARETAKER')")
    public ResponseEntity<ApiResponse<String>> caretakerTest() {
        return ResponseEntity.ok(new ApiResponse<>(true, "Access granted to caretaker", "CARETAKER_OK"));
    }
}

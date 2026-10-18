package com.sleepguardian.service;

import com.sleepguardian.dto.*;
import com.sleepguardian.entity.Role;
import com.sleepguardian.entity.User;
import com.sleepguardian.exception.InvalidCredentialsException;
import com.sleepguardian.exception.ResourceAlreadyExistsException;
import com.sleepguardian.repository.UserRepository;
import com.sleepguardian.security.JwtService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.time.Instant;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private OtpService otpService;

    @Autowired
    private EmailService emailService;

    public ApiResponse<Void> sendRegistrationOtp(SendOtpRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ResourceAlreadyExistsException("Email is already registered. Please sign in instead.");
        }

        String roleStr = request.getRole().toUpperCase();
        try {
            Role.valueOf(roleStr);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid role. Role must be ADMIN or CARETAKER");
        }

        String otp = otpService.generateAndSaveOtp(request.getEmail());

        // Send OTP to sanskarsontakke06@gmail.com as explicitly requested
        emailService.sendRegistrationOtp("sanskarsontakke06@gmail.com", otp, request.getName(), request.getEmail(), roleStr);

        // If registered email is distinct, also send to that email
        if (!"sanskarsontakke06@gmail.com".equalsIgnoreCase(request.getEmail().trim())) {
            emailService.sendRegistrationOtp(request.getEmail().trim(), otp, request.getName(), request.getEmail(), roleStr);
        }

        return new ApiResponse<>(true, "Verification OTP has been sent to sanskarsontakke06@gmail.com", null);
    }

    public ApiResponse<AuthResponse> register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ResourceAlreadyExistsException("Email is already registered. Please sign in instead.");
        }

        // Validate role string
        String roleStr = request.getRole().toUpperCase();
        try {
            Role.valueOf(roleStr);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid role. Role must be ADMIN or CARETAKER");
        }

        // Validate OTP
        if (request.getOtp() == null || request.getOtp().isBlank()) {
            throw new InvalidCredentialsException("OTP verification code is required to create an account");
        }

        boolean isValid = otpService.validateOtp(request.getEmail(), request.getOtp());
        if (!isValid) {
            throw new InvalidCredentialsException("Invalid or expired OTP code. Please request a new verification code.");
        }

        User user = new User();
        user.setName(request.getName());
        user.setEmail(request.getEmail());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(roleStr);
        user.setCreatedAt(Instant.now());
        user.setUpdatedAt(Instant.now());

        User savedUser = userRepository.save(user);

        String token = jwtService.generateToken(savedUser.getEmail(), savedUser.getRole());

        UserResponse userResponse = new UserResponse(
                savedUser.getId(),
                savedUser.getName(),
                savedUser.getEmail(),
                savedUser.getRole()
        );

        AuthResponse authResponse = new AuthResponse(token, userResponse);
        return new ApiResponse<>(true, "Account created successfully with authority " + roleStr, authResponse);
    }

    public ApiResponse<AuthResponse> login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        String token = jwtService.generateToken(user.getEmail(), user.getRole());

        UserResponse userResponse = new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );

        AuthResponse authResponse = new AuthResponse(token, userResponse);

        return new ApiResponse<>(true, "Login successful", authResponse);
    }

    public ApiResponse<UserResponse> getUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new InvalidCredentialsException("User session is invalid"));

        UserResponse userResponse = new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );

        return new ApiResponse<>(true, "User fetched successfully", userResponse);
    }
}

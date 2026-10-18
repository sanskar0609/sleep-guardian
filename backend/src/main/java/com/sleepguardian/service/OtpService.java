package com.sleepguardian.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final int OTP_EXPIRY_MINUTES = 10;
    private final SecureRandom random = new SecureRandom();

    private static class OtpEntry {
        final String otp;
        final Instant expiresAt;

        OtpEntry(String otp, Instant expiresAt) {
            this.otp = otp;
            this.expiresAt = expiresAt;
        }
    }

    private final Map<String, OtpEntry> otpStorage = new ConcurrentHashMap<>();

    public String generateAndSaveOtp(String email) {
        String normalizedEmail = email.trim().toLowerCase();
        int code = 100000 + random.nextInt(900000);
        String otpStr = String.valueOf(code);
        Instant expiry = Instant.now().plus(OTP_EXPIRY_MINUTES, ChronoUnit.MINUTES);

        otpStorage.put(normalizedEmail, new OtpEntry(otpStr, expiry));
        log.info("Generated registration OTP [{}] for email {} (expires in {} mins)", otpStr, normalizedEmail, OTP_EXPIRY_MINUTES);
        return otpStr;
    }

    public boolean validateOtp(String email, String inputOtp) {
        if (email == null || inputOtp == null) {
            return false;
        }
        String normalizedEmail = email.trim().toLowerCase();
        OtpEntry entry = otpStorage.get(normalizedEmail);

        if (entry == null) {
            log.warn("No OTP verification code found for email: {}", normalizedEmail);
            return false;
        }

        if (Instant.now().isAfter(entry.expiresAt)) {
            log.warn("OTP verification code expired for email: {}", normalizedEmail);
            otpStorage.remove(normalizedEmail);
            return false;
        }

        if (entry.otp.equals(inputOtp.trim())) {
            log.info("OTP verification code matched successfully for email: {}", normalizedEmail);
            otpStorage.remove(normalizedEmail); // Invalidate once consumed
            return true;
        }

        log.warn("Incorrect OTP verification code [{}] submitted for email: {}", inputOtp, normalizedEmail);
        return false;
    }

    public void clearOtp(String email) {
        if (email != null) {
            otpStorage.remove(email.trim().toLowerCase());
        }
    }
}


package com.sleepguardian.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    
    private final JavaMailSender emailSender;
    
    @Value("${alert.recipient.email:admin@example.com}")
    private String recipientEmail;

    @Value("${spring.mail.username:noreply@sleepguardian.com}")
    private String senderEmail;

    public EmailService(JavaMailSender emailSender) {
        this.emailSender = emailSender;
    }

    @Async
    public void sendSafetyAlert(String eventType, String objectType, Double confidence, Long cameraId) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(senderEmail);
            message.setTo(recipientEmail);
            message.setSubject("CRITICAL: " + eventType + " Detected at Camera " + cameraId);
            message.setText(String.format("SleepGuardian Safety Alert:\n\n" +
                            "Event: %s\n" +
                            "Object: %s\n" +
                            "Confidence: %.2f%%\n" +
                            "Camera ID: %d\n\n" +
                            "Please check the live cameras immediately.",
                    eventType, objectType, (confidence * 100), cameraId));
            
            // NOTE: This will fail connection tracking unless valid SMTP credentials are in application.properties
            emailSender.send(message);
            log.info("Sent email alert to {} for event {}", recipientEmail, eventType);
        } catch (Exception e) {
            log.error("Failed to send email alert: {}", e.getMessage());
        }
    }

    @Async
    public void sendRegistrationOtp(String targetEmail, String otp, String name, String accountEmail, String role) {
        log.info("Sending registration verification OTP to destination: {}", targetEmail);
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(senderEmail);
            message.setTo(targetEmail);
            message.setSubject("[SleepGuardian] Account Verification Code: " + otp);
            message.setText(String.format(
                    "Hello %s,\n\n" +
                    "A request has been initiated to create a SleepGuardian account with the following details:\n\n" +
                    "• Full Name / Username: %s\n" +
                    "• Account Email: %s\n" +
                    "• Requested Authority / Role: %s\n\n" +
                    "Your One-Time Password (OTP) for account verification is:\n" +
                    "=========================================\n" +
                    "               %s\n" +
                    "=========================================\n\n" +
                    "This verification code will expire in 10 minutes.\n" +
                    "If you did not request this registration, please disregard this email.\n\n" +
                    "— SleepGuardian Security Team",
                    name, name, accountEmail, role, otp
            ));
            emailSender.send(message);
            log.info("Successfully sent registration OTP email to {}", targetEmail);
        } catch (Exception e) {
            log.error("Failed to send registration OTP email to {}: {}. Note: OTP [{}] is recorded in server log.", targetEmail, e.getMessage(), otp);
        }
    }
}

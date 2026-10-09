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
}

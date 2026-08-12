package com.sleepguardian.event.service;

import com.sleepguardian.entity.*;
import com.sleepguardian.event.entity.AiEvent;
import com.sleepguardian.event.entity.AiEventType;
import com.sleepguardian.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

@Service
public class EventProcessingService {

    private static final Logger logger = LoggerFactory.getLogger(EventProcessingService.class);

    @Autowired
    private SleepSessionRepository sleepSessionRepository;

    @Autowired
    private AlertRepository alertRepository;

    @Autowired
    private CameraRepository cameraRepository;

    public void processEvent(AiEvent event) {
        AiEventType type;
        try {
            type = AiEventType.fromValue(event.getEventType());
        } catch (IllegalArgumentException e) {
            logger.error("Unknown event type received: {}", event.getEventType());
            return;
        }

        switch (type) {
            case SLEEP_START:
                handleSleepStart(event);
                break;
            case WAKE_UP:
                handleWakeUp(event);
                break;
            case UNKNOWN_PERSON:
                handleUnknownPerson(event);
                break;
            case CAMERA_OFFLINE:
                handleCameraOffline(event);
                break;
            case MOVEMENT:
                handleMovement(event);
                break;
        }
    }

    private void handleSleepStart(AiEvent event) {
        logger.info("Processing sleep-start event: {}", event.getEventId());
        
        Optional<SleepSession> existing = sleepSessionRepository.findByPersonIdAndStatus(event.getPersonId(), "ACTIVE");
        if (existing.isPresent()) {
            logger.warn("Active sleep session already exists for person: {}", event.getPersonId());
            return;
        }

        SleepSession session = new SleepSession();
        session.setPersonId(event.getPersonId());
        session.setCameraId(event.getCameraId());
        session.setSleepStart(event.getTimestamp());
        session.setStatus("ACTIVE");
        session.setCreatedAt(Instant.now());
        session.setUpdatedAt(Instant.now());

        sleepSessionRepository.save(session);
        logger.info("Created active SleepSession ID: {} for person: {}", session.getId(), event.getPersonId());
    }

    private void handleWakeUp(AiEvent event) {
        logger.info("Processing wake-up event: {}", event.getEventId());
        
        Optional<SleepSession> activeSessionOpt = sleepSessionRepository.findByPersonIdAndStatus(event.getPersonId(), "ACTIVE");
        if (activeSessionOpt.isPresent()) {
            SleepSession session = activeSessionOpt.get();
            session.setWakeTime(event.getTimestamp());
            session.setStatus("COMPLETED");
            
            long duration = Duration.between(session.getSleepStart(), event.getTimestamp()).toSeconds();
            session.setDurationSeconds(duration);
            session.setUpdatedAt(Instant.now());

            sleepSessionRepository.save(session);
            logger.info("Completed SleepSession ID: {} with duration: {} seconds", session.getId(), duration);
        } else {
            logger.warn("No active SleepSession found for wake-up event on person: {}", event.getPersonId());
        }
    }

    private void handleUnknownPerson(AiEvent event) {
        logger.info("Processing unknown-person event: {}", event.getEventId());
        
        Alert alert = new Alert();
        alert.setType("UNKNOWN_PERSON");
        alert.setPersonId(null);
        alert.setCameraId(event.getCameraId());
        alert.setEventId(event.getEventId());
        alert.setMessage("Unknown person detected");
        alert.setStatus("OPEN");
        alert.setCreatedAt(Instant.now());

        alertRepository.save(alert);
        logger.info("Created unknown-person alert ID: {}", alert.getId());
    }

    private void handleCameraOffline(AiEvent event) {
        logger.info("Processing camera-offline event: {}", event.getEventId());

        Optional<Camera> camOpt = cameraRepository.findById(event.getCameraId());
        if (camOpt.isPresent()) {
            Camera cam = camOpt.get();
            cam.setStatus("OFFLINE");
            cam.setUpdatedAt(Instant.now());
            cameraRepository.save(cam);
            logger.info("Updated Camera ID: {} status to OFFLINE", cam.getId());
        } else {
            Camera cam = new Camera();
            cam.setId(event.getCameraId());
            cam.setName("Camera " + event.getCameraId());
            cam.setSource("videos/test1.mp4");
            cam.setStatus("OFFLINE");
            cam.setCreatedAt(Instant.now());
            cam.setUpdatedAt(Instant.now());
            cameraRepository.save(cam);
            logger.info("Created Camera ID: {} on-the-fly with status OFFLINE", cam.getId());
        }

        Alert alert = new Alert();
        alert.setType("CAMERA_OFFLINE");
        alert.setPersonId(null);
        alert.setCameraId(event.getCameraId());
        alert.setEventId(event.getEventId());
        alert.setMessage("Camera " + event.getCameraId() + " is offline");
        alert.setStatus("OPEN");
        alert.setCreatedAt(Instant.now());

        alertRepository.save(alert);
        logger.info("Created camera-offline alert ID: {}", alert.getId());
    }

    private void handleMovement(AiEvent event) {
        logger.info("Processing movement event: {}", event.getEventId());
    }
}

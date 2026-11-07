package com.sleepguardian.event.service;

import com.sleepguardian.entity.*;
import com.sleepguardian.event.entity.AiEvent;
import com.sleepguardian.event.entity.AiEventType;
import com.sleepguardian.repository.*;
import com.sleepguardian.service.PushNotificationService;
import com.sleepguardian.service.SleepSessionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Optional;

@Service
public class EventProcessingService {

    private static final Logger logger = LoggerFactory.getLogger(EventProcessingService.class);

    @Autowired
    private SleepSessionService sleepSessionService;

    @Autowired
    private com.sleepguardian.service.MovementLogService movementLogService;

    @Autowired
    private AlertRepository alertRepository;

    @Autowired
    private CameraRepository cameraRepository;

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private PushNotificationService pushNotificationService;

    public void processEvent(AiEvent event) {
        if (event.getPersonId() != null && !event.getPersonId().trim().isEmpty() && !event.getPersonId().equalsIgnoreCase("Unknown")) {
            Optional<Person> personOpt = personRepository.findByAiPersonId(event.getPersonId())
                    .or(() -> personRepository.findById(event.getPersonId()));
            if (personOpt.isPresent()) {
                String mongoId = personOpt.get().getId();
                logger.info("Resolved AI Person ID '{}' to MongoDB Person ID '{}'", event.getPersonId(), mongoId);
                event.setPersonId(mongoId);
            } else {
                logger.warn("Could not find registered resident with AI Person ID = '{}'", event.getPersonId());
            }
        }

        AiEventType type;
        try {
            type = AiEventType.fromValue(event.getEventType());
        } catch (IllegalArgumentException e) {
            logger.error("Unknown event type received: {}", event.getEventType());
            return;
        }

        if ((event.getPersonId() == null || event.getPersonId().trim().isEmpty() || event.getPersonId().equalsIgnoreCase("Unknown"))
                && (type == AiEventType.SLEEP_START || type == AiEventType.WAKE_UP)) {
            var allPersons = personRepository.findAll();
            if (!allPersons.isEmpty()) {
                String fallbackId = allPersons.get(0).getId();
                logger.info("Auto-associated event {} without recognized person to registered resident: {}", type, fallbackId);
                event.setPersonId(fallbackId);
            }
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
            case FALL:
                handleFall(event);
                break;
            case FIGHT:
                handleFight(event);
                break;
            case SHOUT:
                handleShout(event);
                break;
        }
    }

    private void handleSleepStart(AiEvent event) {
        String nameOrId = getPersonName(event.getPersonId());
        logger.info("Processing sleep-start event for: {} (Event ID: {})", nameOrId, event.getEventId());
        sleepSessionService.startSession(
                event.getPersonId(),
                event.getCameraId(),
                event.getTimestamp(),
                event.getEventId());
    }

    private void handleWakeUp(AiEvent event) {
        String nameOrId = getPersonName(event.getPersonId());
        logger.info("Processing wake-up event for: {} (Event ID: {})", nameOrId, event.getEventId());
        sleepSessionService.completeSession(
                event.getPersonId(),
                event.getTimestamp(),
                event.getEventId());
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

        Alert saved = alertRepository.save(alert);
        logger.info("Created unknown-person alert ID: {}", saved.getId());
        dispatchNotificationSilently(saved);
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

        Alert saved = alertRepository.save(alert);
        logger.info("Created camera-offline alert ID: {}", saved.getId());
        dispatchNotificationSilently(saved);
    }

    private void handleMovement(AiEvent event) {
        logger.info("Processing movement event: {}", event.getEventId());
        movementLogService.processMovementEvent(event);
    }

    private void handleFall(AiEvent event) {
        logger.info("Processing fall event: {}", event.getEventId());
        Alert alert = new Alert();
        alert.setType("FALL");
        alert.setPersonId(event.getPersonId());
        alert.setCameraId(event.getCameraId());
        alert.setEventId(event.getEventId());
        String nameOrId = getPersonName(event.getPersonId());
        alert.setMessage("Fall detected" + (nameOrId != null ? " for " + nameOrId : ""));
        alert.setStatus("OPEN");
        alert.setCreatedAt(Instant.now());
        Alert saved = alertRepository.save(alert);
        logger.info("Created fall alert ID: {}", saved.getId());
        dispatchNotificationSilently(saved);
    }

    private void handleFight(AiEvent event) {
        logger.info("Processing fight event: {}", event.getEventId());
        Alert alert = new Alert();
        alert.setType("FIGHT");
        alert.setPersonId(event.getPersonId());
        alert.setCameraId(event.getCameraId());
        alert.setEventId(event.getEventId());
        String nameOrId = getPersonName(event.getPersonId());
        alert.setMessage(
                "Fight/violence detected" + (nameOrId != null ? " near " + nameOrId : ""));
        alert.setStatus("OPEN");
        alert.setCreatedAt(Instant.now());
        Alert saved = alertRepository.save(alert);
        logger.info("Created fight alert ID: {}", saved.getId());
        dispatchNotificationSilently(saved);
    }

    private void handleShout(AiEvent event) {
        logger.info("Processing shout event: {}", event.getEventId());
        Alert alert = new Alert();
        alert.setType("SHOUT");
        alert.setPersonId(event.getPersonId());
        alert.setCameraId(event.getCameraId());
        alert.setEventId(event.getEventId());
        String nameOrId = getPersonName(event.getPersonId());
        alert.setMessage(
                "Shout/screaming detected" + (nameOrId != null ? " from " + nameOrId : ""));
        alert.setStatus("OPEN");
        alert.setCreatedAt(Instant.now());
        Alert saved = alertRepository.save(alert);
        logger.info("Created shout alert ID: {}", saved.getId());
        dispatchNotificationSilently(saved);
    }

    private void dispatchNotificationSilently(Alert alert) {
        try {
            pushNotificationService.sendAlertNotification(alert);
        } catch (Exception e) {
            logger.error("Failed to dispatch push notification for alert {}: {}", alert.getId(), e.getMessage());
        }
    }

    private String getPersonName(String personId) {
        if (personId == null || personId.trim().isEmpty()) {
            return null;
        }
        Optional<Person> personOpt = personRepository.findById(personId);
        if (personOpt.isPresent()) {
            return personOpt.get().getName();
        }
        personOpt = personRepository.findByAiPersonId(personId);
        if (personOpt.isPresent()) {
            return personOpt.get().getName();
        }
        return personId;
    }
}

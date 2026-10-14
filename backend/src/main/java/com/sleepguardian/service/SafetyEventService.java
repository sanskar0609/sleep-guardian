package com.sleepguardian.service;

import com.sleepguardian.dto.SafetyEventRequest;
import com.sleepguardian.entity.SafetyEvent;
import com.sleepguardian.repository.SafetyEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
public class SafetyEventService {

    private static final Logger log = LoggerFactory.getLogger(SafetyEventService.class);

    private final SafetyEventRepository repository;
    private final EmailService emailService;

    public SafetyEventService(SafetyEventRepository repository, EmailService emailService) {
        this.repository = repository;
        this.emailService = emailService;
    }

    // Configurable global cooldown in seconds (e.g. 10s)
    @Value("${safety.event.cooldown.seconds:10}")
    private int eventCooldownSeconds;

    @Transactional
    public SafetyEvent createEvent(SafetyEventRequest request) {
        // Enforce supported safety types
        if (!isSupportedSafetyType(request.getEventType(), request.getObjectType())) {
            log.warn("Ignored unsupported safety event type: {} for object: {}", request.getEventType(),
                    request.getObjectType());
            return null; // Or throw exception depending on strictness
        }

        LocalDateTime now = LocalDateTime.now();

        // Check weapon event cooldown (prevent spamming identical events per camera)
        Optional<SafetyEvent> lastEventOpt = repository.findTopByCameraIdAndEventTypeOrderByTimestampDesc(
                request.getCameraId(), request.getEventType());

        if (lastEventOpt.isPresent()) {
            SafetyEvent lastEvent = lastEventOpt.get();
            long secondsSinceLast = ChronoUnit.SECONDS.between(lastEvent.getTimestamp(), now);

            if (secondsSinceLast < eventCooldownSeconds) {
                log.info("Cooldown active for event {}, rejecting duplicate request.", request.getEventType());
                throw new IllegalStateException("Event is in cooldown period.");
            }
        }

        SafetyEvent event = new SafetyEvent();
        event.setCameraId(request.getCameraId());
        event.setEventType(request.getEventType());
        event.setObjectType(request.getObjectType());
        event.setConfidence(request.getConfidence());
        event.setTimestamp(now);
        event.setStatus("ACTIVE");

        SafetyEvent saved = repository.save(event);
        
        // Trigger email notification!
        emailService.sendSafetyAlert(saved.getEventType(), saved.getObjectType(), saved.getConfidence(), saved.getCameraId());
        
        return saved;
    }

    public List<SafetyEvent> getAllEvents() {
        return repository.findAll();
    }

    public SafetyEvent getEventById(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("SafetyEvent not found with ID: " + id));
    }

    public SafetyEvent updateStatus(String id, String status) {
        SafetyEvent event = getEventById(id);
        event.setStatus(status);
        return repository.save(event);
    }

    private boolean isSupportedSafetyType(String eventType, String objectType) {
        if (eventType == null) return false;
        String upper = eventType.toUpperCase();
        return upper.contains("PISTOL") || upper.contains("KNIFE") || upper.contains("WEAPON") || upper.contains("GUN")
                || upper.contains("FALL") || upper.contains("FIGHT") || upper.contains("SHOUT")
                || upper.contains("UNKNOWN") || upper.contains("INTRUDER") || upper.contains("THREAT")
                || upper.contains("EMERGENCY");
    }
}

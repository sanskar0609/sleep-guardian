package com.sleepguardian.service;

import com.sleepguardian.dto.MovementLogResponse;
import com.sleepguardian.dto.MovementSummaryResponse;
import com.sleepguardian.entity.*;
import com.sleepguardian.event.entity.AiEvent;
import com.sleepguardian.exception.*;
import com.sleepguardian.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class MovementLogService {

    private static final Logger logger = LoggerFactory.getLogger(MovementLogService.class);

    @Autowired
    private MovementLogRepository movementLogRepository;

    @Autowired
    private SleepSessionRepository sleepSessionRepository;

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private CameraRepository cameraRepository;

    @Autowired
    private MongoTemplate mongoTemplate;

    public void processMovementEvent(AiEvent event) {
        // 1. Idempotency Check
        if (movementLogRepository.existsByEventId(event.getEventId())) {
            logger.info("Duplicate movement event detected (movement log level): {}", event.getEventId());
            return;
        }

        // 2. Validate required fields
        if (event.getEventId() == null || event.getEventId().isBlank()) {
            throw new IllegalArgumentException("eventId is required");
        }
        if (event.getCameraId() == null || event.getCameraId().isBlank()) {
            throw new IllegalArgumentException("cameraId is required");
        }
        if (event.getPersonId() == null || event.getPersonId().isBlank()) {
            throw new IllegalArgumentException("personId is required");
        }
        if (event.getTimestamp() == null) {
            throw new IllegalArgumentException("timestamp is required");
        }
        if (event.getMetadata() == null || !event.getMetadata().containsKey("movementScore")) {
            throw new IllegalArgumentException("movementScore is required");
        }

        Object scoreObj = event.getMetadata().get("movementScore");
        if (!(scoreObj instanceof Number)) {
            throw new IllegalArgumentException("movementScore must be numeric");
        }

        double score = ((Number) scoreObj).doubleValue();
        if (score < 0.0) {
            throw new IllegalArgumentException("movementScore must be non-negative");
        }

        // 3. Verify person and camera exist in database
        if (!personRepository.existsById(event.getPersonId())) {
            throw new ResourceNotFoundException("Person not found with ID: " + event.getPersonId());
        }
        if (!cameraRepository.existsById(event.getCameraId())) {
            throw new ResourceNotFoundException("Camera not found with ID: " + event.getCameraId());
        }

        // 4. Find active sleep session and update interruption count atomically
        Optional<SleepSession> activeSessionOpt = sleepSessionRepository.findByPersonIdAndStatus(event.getPersonId(), SleepSessionStatus.IN_PROGRESS.name());
        String sleepSessionId = null;
        if (activeSessionOpt.isPresent()) {
            SleepSession activeSession = activeSessionOpt.get();
            sleepSessionId = activeSession.getId();

            // Perform atomic increment using MongoTemplate
            Query query = new Query(Criteria.where("id").is(activeSession.getId()));
            Update update = new Update().inc("interruptionCount", 1).set("updatedAt", Instant.now());
            mongoTemplate.updateFirst(query, update, SleepSession.class);
            logger.info("Incremented interruptionCount for active sleep session ID = {}", sleepSessionId);
        } else {
            logger.warn("No active sleep session found for person ID = {} during movement event. Logged with sleepSessionId = null.", event.getPersonId());
        }

        // 5. Construct and Save MovementLog
        String movementType = (String) event.getMetadata().get("movementType");
        if (movementType == null) {
            movementType = "BODY_MOVEMENT"; // default fallback
        }

        Double durationSecObj = null;
        if (event.getMetadata().containsKey("durationSeconds")) {
            Object durObj = event.getMetadata().get("durationSeconds");
            if (durObj instanceof Number) {
                durationSecObj = ((Number) durObj).doubleValue();
            }
        }

        MovementLog log = new MovementLog(
                null,
                event.getEventId(),
                event.getPersonId(),
                event.getCameraId(),
                sleepSessionId,
                event.getTimestamp(),
                score,
                movementType,
                durationSecObj,
                Instant.now()
        );

        movementLogRepository.save(log);
        logger.info("Saved MovementLog ID = {} for event ID = {}", log.getId(), event.getEventId());
    }

    public MovementLogResponse saveMovement(MovementLog log) {
        MovementLog saved = movementLogRepository.save(log);
        return mapToResponse(saved);
    }

    public MovementLogResponse findMovementById(String id) {
        MovementLog log = movementLogRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Movement log not found with ID: " + id));
        return mapToResponse(log);
    }

    public List<MovementLogResponse> getMovementsForSession(String sessionId) {
        // Validate session exists
        if (!sleepSessionRepository.existsById(sessionId)) {
            throw new ResourceNotFoundException("Sleep session not found with ID: " + sessionId);
        }
        return movementLogRepository.findBySleepSessionIdOrderByTimestampAsc(sessionId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<MovementLogResponse> getMovementsForPerson(String personId) {
        // Validate person exists
        if (!personRepository.existsById(personId)) {
            throw new ResourceNotFoundException("Person not found with ID: " + personId);
        }
        return movementLogRepository.findByPersonIdOrderByTimestampDesc(personId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public long countMovementsForSession(String sessionId) {
        return movementLogRepository.countBySleepSessionId(sessionId);
    }

    public MovementSummaryResponse getMovementSummary(String sessionId) {
        SleepSession session = sleepSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Sleep session not found with ID: " + sessionId));

        List<MovementLog> logs = movementLogRepository.findBySleepSessionIdOrderByTimestampAsc(sessionId);

        long totalMovements = logs.size();
        long interruptionCount = session.getInterruptionCount() != null ? session.getInterruptionCount() : 0;
        
        Double averageMovementScore = 0.0;
        Double maximumMovementScore = 0.0;
        Instant firstMovementTime = null;
        Instant lastMovementTime = null;

        if (!logs.isEmpty()) {
            double sum = 0.0;
            for (MovementLog log : logs) {
                sum += log.getMovementScore();
                if (log.getMovementScore() > maximumMovementScore) {
                    maximumMovementScore = log.getMovementScore();
                }
            }
            averageMovementScore = sum / totalMovements;
            
            // Round average to 2 decimal places
            averageMovementScore = Math.round(averageMovementScore * 100.0) / 100.0;
            maximumMovementScore = Math.round(maximumMovementScore * 100.0) / 100.0;

            firstMovementTime = logs.get(0).getTimestamp();
            lastMovementTime = logs.get(logs.size() - 1).getTimestamp();
        }

        return new MovementSummaryResponse(
                sessionId,
                totalMovements,
                interruptionCount,
                averageMovementScore,
                maximumMovementScore,
                firstMovementTime,
                lastMovementTime
        );
    }

    public MovementLogResponse mapToResponse(MovementLog log) {
        return new MovementLogResponse(
                log.getId(),
                log.getEventId(),
                log.getPersonId(),
                log.getCameraId(),
                log.getSleepSessionId(),
                log.getTimestamp(),
                log.getMovementScore(),
                log.getMovementType(),
                log.getDurationSeconds(),
                log.getCreatedAt()
        );
    }
}

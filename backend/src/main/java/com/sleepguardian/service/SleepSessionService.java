package com.sleepguardian.service;

import com.sleepguardian.dto.SleepSessionResponse;
import com.sleepguardian.entity.*;
import com.sleepguardian.exception.*;
import com.sleepguardian.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class SleepSessionService {

    private static final Logger logger = LoggerFactory.getLogger(SleepSessionService.class);

    @Autowired
    private SleepSessionRepository sleepSessionRepository;

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private CameraRepository cameraRepository;

    @Autowired
    private UserRepository userRepository;

    private String getAuthenticatedCaretakerId() {
        String email = (String) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new InvalidCredentialsException("Caretaker session is invalid"));
        return user.getId();
    }

    private boolean isCurrentUserAdmin() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"));
    }

    public void verifyPersonAccess(String personId) {
        if (!isCurrentUserAdmin()) {
            Person person = personRepository.findById(personId)
                    .orElseThrow(() -> new ResourceNotFoundException("Person not found with ID: " + personId));
            String currentCaretakerId = getAuthenticatedCaretakerId();
            if (!person.getCaretakerId().equals(currentCaretakerId)) {
                throw new AccessDeniedException("Access denied: You do not manage this person.");
            }
        }
    }

    public SleepSession startSession(String personId, String cameraId, Instant sleepStart, String sourceEventId) {
        // Validate person exists
        personRepository.findById(personId)
                .orElseThrow(() -> new ResourceNotFoundException("Person not found with ID: " + personId));

        // Validate camera exists
        cameraRepository.findById(cameraId)
                .orElseThrow(() -> new ResourceNotFoundException("Camera not found with ID: " + cameraId));

        // Check active session
        Optional<SleepSession> activeOpt = sleepSessionRepository.findByPersonIdAndStatus(personId, SleepSessionStatus.IN_PROGRESS.name());
        if (activeOpt.isPresent()) {
            logger.warn("Active sleep session already exists for person: {}", personId);
            return activeOpt.get();
        }

        SleepSession session = new SleepSession();
        session.setPersonId(personId);
        session.setCameraId(cameraId);
        session.setSleepStart(sleepStart);
        session.setStatus(SleepSessionStatus.IN_PROGRESS.name());
        session.setSourceEventId(sourceEventId);
        session.setInterruptionCount(0);
        session.setCreatedAt(Instant.now());
        session.setUpdatedAt(Instant.now());

        SleepSession saved = sleepSessionRepository.save(session);
        logger.info("Started new active sleep session: ID = {} for person ID = {}", saved.getId(), personId);
        return saved;
    }

    public SleepSession completeSession(String personId, Instant wakeTime, String wakeEventId) {
        // Validate person exists
        if (!personRepository.existsById(personId)) {
            throw new ResourceNotFoundException("Person not found with ID: " + personId);
        }

        Optional<SleepSession> activeOpt = sleepSessionRepository.findByPersonIdAndStatus(personId, SleepSessionStatus.IN_PROGRESS.name());
        if (activeOpt.isEmpty()) {
            logger.warn("No active sleep session found for person: {}", personId);
            return null;
        }

        SleepSession session = activeOpt.get();

        // Validate timestamp
        if (wakeTime.isBefore(session.getSleepStart())) {
            throw new IllegalArgumentException("Wake time cannot be before sleep start");
        }

        session.setWakeTime(wakeTime);
        session.setDurationSeconds(Duration.between(session.getSleepStart(), wakeTime).toSeconds());
        session.setStatus(SleepSessionStatus.COMPLETED.name());
        session.setWakeEventId(wakeEventId);
        session.setUpdatedAt(Instant.now());

        SleepSession saved = sleepSessionRepository.save(session);
        logger.info("Completed sleep session: ID = {}, duration = {} seconds", saved.getId(), saved.getDurationSeconds());
        return saved;
    }

    public SleepSessionResponse getSession(String id) {
        SleepSession session = sleepSessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sleep session not found with ID: " + id));

        verifyPersonAccess(session.getPersonId());

        return mapToResponse(session);
    }

    public List<SleepSessionResponse> getPersonSessions(String personId) {
        verifyPersonAccess(personId);

        List<SleepSession> sessions = sleepSessionRepository.findByPersonIdOrderBySleepStartDesc(personId);
        return sessions.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public List<SleepSessionResponse> getCameraSessions(String cameraId) {
        if (!cameraRepository.existsById(cameraId)) {
            throw new ResourceNotFoundException("Camera not found with ID: " + cameraId);
        }

        List<SleepSession> sessions = sleepSessionRepository.findByCameraIdOrderBySleepStartDesc(cameraId);
        
        // Filter by person ownership if caretaker
        if (!isCurrentUserAdmin()) {
            String currentCaretakerId = getAuthenticatedCaretakerId();
            return sessions.stream()
                    .filter(s -> {
                        Optional<Person> personOpt = personRepository.findById(s.getPersonId());
                        return personOpt.isPresent() && personOpt.get().getCaretakerId().equals(currentCaretakerId);
                    })
                    .map(this::mapToResponse)
                    .collect(Collectors.toList());
        }

        return sessions.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public SleepSessionResponse mapToResponse(SleepSession session) {
        return new SleepSessionResponse(
                session.getId(),
                session.getPersonId(),
                session.getCameraId(),
                session.getSleepStart(),
                session.getWakeTime(),
                session.getDurationSeconds(),
                session.getStatus(),
                session.getInterruptionCount(),
                session.getCreatedAt(),
                session.getUpdatedAt()
        );
    }
}

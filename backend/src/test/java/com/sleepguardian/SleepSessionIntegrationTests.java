package com.sleepguardian;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sleepguardian.entity.*;
import com.sleepguardian.event.dto.AiEventRequest;
import com.sleepguardian.event.repository.AiEventRepository;
import com.sleepguardian.repository.*;
import com.sleepguardian.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Optional;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class SleepSessionIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private CameraRepository cameraRepository;

    @Autowired
    private SleepSessionRepository sleepSessionRepository;

    @Autowired
    private MovementLogRepository movementLogRepository;

    @Autowired
    private AiEventRepository aiEventRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private ObjectMapper objectMapper;

    @Value("${ai.service.secret:development-secret-key-change-me}")
    private String aiServiceSecret;

    private String caretakerToken;
    private String otherCaretakerToken;
    private String adminToken;
    
    private String caretakerId;
    private String otherCaretakerId;
    
    private Person person;
    private Camera camera;

    @BeforeEach
    void setUp() {
        aiEventRepository.deleteAll();
        sleepSessionRepository.deleteAll();
        movementLogRepository.deleteAll();
        personRepository.deleteAll();
        cameraRepository.deleteAll();
        userRepository.deleteAll();

        // 1. Create caretaker 1
        User caretaker1 = new User(null, "Caretaker 1", "caretaker1@example.com", passwordEncoder.encode("Pass@123"), "CARETAKER", Instant.now(), Instant.now());
        caretaker1 = userRepository.save(caretaker1);
        caretakerId = caretaker1.getId();
        caretakerToken = jwtService.generateToken(caretaker1.getEmail(), "CARETAKER");

        // 2. Create caretaker 2
        User caretaker2 = new User(null, "Caretaker 2", "caretaker2@example.com", passwordEncoder.encode("Pass@123"), "CARETAKER", Instant.now(), Instant.now());
        caretaker2 = userRepository.save(caretaker2);
        otherCaretakerId = caretaker2.getId();
        otherCaretakerToken = jwtService.generateToken(caretaker2.getEmail(), "CARETAKER");

        // 3. Create Admin
        User admin = new User(null, "Admin", "admin@example.com", passwordEncoder.encode("Pass@123"), "ADMIN", Instant.now(), Instant.now());
        admin = userRepository.save(admin);
        adminToken = jwtService.generateToken(admin.getEmail(), "ADMIN");

        // 4. Create Person (assigned to Caretaker 1)
        person = new Person();
        person.setName("John Doe");
        person.setAge(75);
        person.setGender("MALE");
        person.setRoom("Room 101");
        person.setBed("Bed A");
        person.setCaretakerId(caretakerId);
        person.setFaceRegistrationStatus("REGISTERED");
        person.setAiPersonId("ai-john");
        person.setCreatedAt(Instant.now());
        person.setUpdatedAt(Instant.now());
        person = personRepository.save(person);

        // 5. Create Camera
        camera = new Camera("cam-001", "Main Room Camera", "videos/test1.mp4", "ONLINE", Instant.now(), Instant.now());
        camera = cameraRepository.save(camera);
    }

    // --- TEST 1-5: Create sleep session from sleep-start, check fields & status ---
    @Test
    void testCreateSleepSessionFromSleepStart() throws Exception {
        Instant sleepTime = Instant.parse("2026-08-12T19:30:15Z");
        AiEventRequest event = new AiEventRequest("evt-sleep-001", "sleep-start", sleepTime, camera.getId(), person.getId(), "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk());

        List<SleepSession> sessions = sleepSessionRepository.findAll();
        assertEquals(1, sessions.size());
        
        SleepSession session = sessions.get(0);
        assertEquals(SleepSessionStatus.IN_PROGRESS.name(), session.getStatus());
        assertEquals(person.getId(), session.getPersonId());
        assertEquals(camera.getId(), session.getCameraId());
        assertEquals(sleepTime, session.getSleepStart());
        assertNull(session.getWakeTime());
        assertNull(session.getDurationSeconds());
        assertEquals("evt-sleep-001", session.getSourceEventId());
    }

    // --- TEST 6-7: Duplicate sleep-start and active session protection ---
    @Test
    void testDuplicateSleepStartAndActiveSessionProtection() throws Exception {
        Instant time1 = Instant.parse("2026-08-12T19:30:15Z");
        AiEventRequest event1 = new AiEventRequest("evt-sleep-001", "sleep-start", time1, camera.getId(), person.getId(), "1", new HashMap<>());

        // First sleep-start
        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event1)))
                .andExpect(status().isOk());

        // Duplicate sleep-start event (eventId level duplicate checking)
        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event1)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicate", is(true)));

        // Different eventId sleep-start while session is IN_PROGRESS
        Instant time2 = Instant.parse("2026-08-12T19:40:00Z");
        AiEventRequest event2 = new AiEventRequest("evt-sleep-002", "sleep-start", time2, camera.getId(), person.getId(), "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event2)))
                .andExpect(status().isOk()); // Returns 200, but doesn't duplicate

        // Verify only 1 session was created in DB
        List<SleepSession> sessions = sleepSessionRepository.findAll();
        assertEquals(1, sessions.size());
    }

    // --- TEST 8-12: Wake-up event, completed status, wakeTime, duration calculation ---
    @Test
    void testWakeUpEventAndDurationCalculation() throws Exception {
        // Setup initial active session
        Instant sleepTime = Instant.parse("2026-08-12T19:30:00Z");
        SleepSession activeSession = new SleepSession(null, person.getId(), camera.getId(), sleepTime, null, null, 
                SleepSessionStatus.IN_PROGRESS.name(), "evt-sleep-001", null, Instant.now(), Instant.now());
        sleepSessionRepository.save(activeSession);

        Instant wakeTime = Instant.parse("2026-08-12T22:15:10Z"); // 2 hours 45 mins 10 secs = 9910 seconds
        AiEventRequest event = new AiEventRequest("evt-wake-001", "wake-up", wakeTime, camera.getId(), person.getId(), "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk());

        List<SleepSession> sessions = sleepSessionRepository.findAll();
        assertEquals(1, sessions.size());
        
        SleepSession session = sessions.get(0);
        assertEquals(SleepSessionStatus.COMPLETED.name(), session.getStatus());
        assertEquals(wakeTime, session.getWakeTime());
        assertEquals(9910L, session.getDurationSeconds());
        assertEquals("evt-wake-001", session.getWakeEventId());
    }

    // --- TEST 13: Duplicate wake-up event ---
    @Test
    void testDuplicateWakeUp() throws Exception {
        // Setup initial active session
        Instant sleepTime = Instant.parse("2026-08-12T19:30:00Z");
        SleepSession activeSession = new SleepSession(null, person.getId(), camera.getId(), sleepTime, null, null, 
                SleepSessionStatus.IN_PROGRESS.name(), "evt-sleep-001", null, Instant.now(), Instant.now());
        sleepSessionRepository.save(activeSession);

        Instant wakeTime = Instant.parse("2026-08-12T22:15:10Z");
        AiEventRequest event = new AiEventRequest("evt-wake-001", "wake-up", wakeTime, camera.getId(), person.getId(), "1", new HashMap<>());

        // First wake-up -> completes session
        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk());

        // Second duplicate wake-up -> returns duplicate status successfully
        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicate", is(true)));
    }

    // --- TEST 14: Wake-up without active session ---
    @Test
    void testWakeUpWithoutActiveSession() throws Exception {
        AiEventRequest event = new AiEventRequest("evt-wake-002", "wake-up", Instant.now(), camera.getId(), person.getId(), "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk()); // Handled gracefully, returns 200

        List<SleepSession> sessions = sleepSessionRepository.findAll();
        assertTrue(sessions.isEmpty());
    }

    // --- TEST 15-16: Person not found and Camera not found ---
    @Test
    void testPersonNotFound() throws Exception {
        AiEventRequest event = new AiEventRequest("evt-sleep-002", "sleep-start", Instant.now(), camera.getId(), "non-existent-person", "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Person not found")));
    }

    @Test
    void testCameraNotFound() throws Exception {
        AiEventRequest event = new AiEventRequest("evt-sleep-003", "sleep-start", Instant.now(), "non-existent-camera", person.getId(), "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Camera not found")));
    }

    // --- TEST 17-18: Invalid timestamp & Negative duration prevention ---
    @Test
    void testInvalidTimestampWakeBeforeSleep() throws Exception {
        // Setup initial active session
        Instant sleepTime = Instant.parse("2026-08-12T19:30:00Z");
        SleepSession activeSession = new SleepSession(null, person.getId(), camera.getId(), sleepTime, null, null, 
                SleepSessionStatus.IN_PROGRESS.name(), "evt-sleep-001", null, Instant.now(), Instant.now());
        sleepSessionRepository.save(activeSession);

        // Wake time before sleep start
        Instant invalidWakeTime = Instant.parse("2026-08-12T19:25:00Z");
        AiEventRequest event = new AiEventRequest("evt-wake-002", "wake-up", invalidWakeTime, camera.getId(), person.getId(), "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Wake time cannot be before sleep start")));

        // Verify session remains IN_PROGRESS
        SleepSession session = sleepSessionRepository.findById(activeSession.getId()).orElseThrow();
        assertEquals(SleepSessionStatus.IN_PROGRESS.name(), session.getStatus());
        assertNull(session.getWakeTime());
    }

    // --- TEST 19-21: Unauthorized access, Admin access, Caretaker access ---
    @Test
    void testAccessAuthorizations() throws Exception {
        // Save a sleep session
        SleepSession completed = new SleepSession(null, person.getId(), camera.getId(), Instant.now(), Instant.now(), 1000L, 
                SleepSessionStatus.COMPLETED.name(), "evt-sleep-001", "evt-wake-001", Instant.now(), Instant.now());
        completed = sleepSessionRepository.save(completed);

        // 1. Unauthorized (No token)
        mockMvc.perform(get("/api/sleep-sessions/" + completed.getId()))
                .andExpect(status().isUnauthorized());

        // 2. Caretaker of this person (Authorized)
        mockMvc.perform(get("/api/sleep-sessions/" + completed.getId())
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.id", is(completed.getId())));

        // 3. Caretaker of another person (Access Denied)
        mockMvc.perform(get("/api/sleep-sessions/" + completed.getId())
                        .header("Authorization", "Bearer " + otherCaretakerToken))
                .andExpect(status().isForbidden());

        // 4. Admin (Authorized)
        mockMvc.perform(get("/api/sleep-sessions/" + completed.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));
    }

    // --- TEST 22-24: Get session by ID, Get person sessions, MongoDB persistence ---
    @Test
    void testGetSessionAndPersonSessions() throws Exception {
        SleepSession s1 = new SleepSession(null, person.getId(), camera.getId(), Instant.now(), Instant.now(), 500L, 
                SleepSessionStatus.COMPLETED.name(), "evt-sleep-001", "evt-wake-001", Instant.now(), Instant.now());
        s1 = sleepSessionRepository.save(s1);

        // Get session by ID
        mockMvc.perform(get("/api/sleep-sessions/" + s1.getId())
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id", is(s1.getId())))
                .andExpect(jsonPath("$.data.personId", is(person.getId())))
                .andExpect(jsonPath("$.data.status", is("COMPLETED")));

        // Get person sessions
        mockMvc.perform(get("/api/persons/" + person.getId() + "/sleep-sessions")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id", is(s1.getId())));
    }

    // --- TEST 25-26: Multiple completed sessions and New session after completion ---
    @Test
    void testMultipleCompletedSessionsAndLifecycleTransitions() throws Exception {
        // Session 1 completed
        Instant t1Start = Instant.parse("2026-08-12T10:00:00Z");
        Instant t1Wake = Instant.parse("2026-08-12T12:00:00Z");
        SleepSession s1 = new SleepSession(null, person.getId(), camera.getId(), t1Start, t1Wake, 7200L, 
                SleepSessionStatus.COMPLETED.name(), "s1-start", "s1-wake", Instant.now(), Instant.now());
        sleepSessionRepository.save(s1);

        // Session 2 completed
        Instant t2Start = Instant.parse("2026-08-12T15:00:00Z");
        Instant t2Wake = Instant.parse("2026-08-12T16:00:00Z");
        SleepSession s2 = new SleepSession(null, person.getId(), camera.getId(), t2Start, t2Wake, 3600L, 
                SleepSessionStatus.COMPLETED.name(), "s2-start", "s2-wake", Instant.now(), Instant.now());
        sleepSessionRepository.save(s2);

        // Validate multiple completed sessions returned in order
        mockMvc.perform(get("/api/persons/" + person.getId() + "/sleep-sessions")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andExpect(jsonPath("$.data[0].sleepStart", is(t2Start.toString()))) // Descending order
                .andExpect(jsonPath("$.data[1].sleepStart", is(t1Start.toString())));

        // Session 3 - New sleep session after completion
        Instant t3Start = Instant.parse("2026-08-12T23:00:00Z");
        AiEventRequest event = new AiEventRequest("evt-sleep-003", "sleep-start", t3Start, camera.getId(), person.getId(), "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk());

        // Verify new IN_PROGRESS session created
        List<SleepSession> sessions = sleepSessionRepository.findAll();
        assertEquals(3, sessions.size());
        
        Optional<SleepSession> active = sleepSessionRepository.findByPersonIdAndStatus(person.getId(), SleepSessionStatus.IN_PROGRESS.name());
        assertTrue(active.isPresent());
        assertEquals(t3Start, active.get().getSleepStart());
    }

    // --- MOVEMENT TESTS ---

    @Test
    void testMovementEventLifecycleAndIntegration() throws Exception {
        // 1. Create active sleep session
        Instant sleepTime = Instant.parse("2026-08-12T19:30:00Z");
        SleepSession activeSession = new SleepSession(null, person.getId(), camera.getId(), sleepTime, null, null, 
                SleepSessionStatus.IN_PROGRESS.name(), "evt-sleep-001", null, 0, Instant.now(), Instant.now());
        activeSession = sleepSessionRepository.save(activeSession);

        // 2. Send valid movement event
        Instant movementTime = Instant.parse("2026-08-12T20:00:00Z");
        java.util.Map<String, Object> metadata = new java.util.HashMap<>();
        metadata.put("movementScore", 0.45);
        metadata.put("movementType", "body-movement");
        AiEventRequest event = new AiEventRequest("evt-move-001", "movement", movementTime, camera.getId(), person.getId(), "1", metadata);

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk());

        // Check MovementLog stored in MongoDB & associated fields
        List<MovementLog> logs = movementLogRepository.findAll();
        assertEquals(1, logs.size());
        MovementLog log = logs.get(0);
        assertEquals("evt-move-001", log.getEventId());
        assertEquals(person.getId(), log.getPersonId());
        assertEquals(camera.getId(), log.getCameraId());
        assertEquals(activeSession.getId(), log.getSleepSessionId()); // linked
        assertEquals(movementTime, log.getTimestamp());
        assertEquals(0.45, log.getMovementScore());
        assertEquals("body-movement", log.getMovementType());

        // Check SleepSession interruptionCount incremented
        SleepSession updatedSession = sleepSessionRepository.findById(activeSession.getId()).orElseThrow();
        assertEquals(1, updatedSession.getInterruptionCount());

        // 3. Movement Event Idempotency & Duplicate Protection
        // Resending exact same event -> should return duplicate: True and NOT double increment or duplicate log
        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicate", is(true)));

        assertEquals(1, movementLogRepository.findAll().size());
        assertEquals(1, sleepSessionRepository.findById(activeSession.getId()).orElseThrow().getInterruptionCount());

        // 4. Multiple movement events
        Instant movementTime2 = Instant.parse("2026-08-12T21:00:00Z");
        java.util.Map<String, Object> metadata2 = new java.util.HashMap<>();
        metadata2.put("movementScore", 0.65);
        metadata2.put("movementType", "body-movement");
        AiEventRequest event2 = new AiEventRequest("evt-move-002", "movement", movementTime2, camera.getId(), person.getId(), "1", metadata2);

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event2)))
                .andExpect(status().isOk());

        assertEquals(2, movementLogRepository.findAll().size());
        assertEquals(2, sleepSessionRepository.findById(activeSession.getId()).orElseThrow().getInterruptionCount());

        // 5. Movement without active session
        // First complete the active session
        activeSession.setStatus(SleepSessionStatus.COMPLETED.name());
        sleepSessionRepository.save(activeSession);

        Instant movementTime3 = Instant.parse("2026-08-12T23:00:00Z");
        java.util.Map<String, Object> metadata3 = new java.util.HashMap<>();
        metadata3.put("movementScore", 0.15);
        metadata3.put("movementType", "body-movement");
        AiEventRequest event3 = new AiEventRequest("evt-move-003", "movement", movementTime3, camera.getId(), person.getId(), "1", metadata3);

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event3)))
                .andExpect(status().isOk());

        // Should save log with sleepSessionId = null and not crash
        List<MovementLog> allLogs = movementLogRepository.findAll();
        assertEquals(3, allLogs.size());
        
        MovementLog log3 = allLogs.stream()
                .filter(l -> l.getEventId().equals("evt-move-003"))
                .findFirst()
                .orElse(null);
        assertNotNull(log3);
        assertNull(log3.getSleepSessionId());
    }

    @Test
    void testMovementEventValidations() throws Exception {
        // Invalid movement score (negative)
        java.util.Map<String, Object> metadata = new java.util.HashMap<>();
        metadata.put("movementScore", -0.1);
        metadata.put("movementType", "body-movement");
        AiEventRequest event = new AiEventRequest("evt-move-bad-1", "movement", Instant.now(), camera.getId(), person.getId(), "1", metadata);

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("movementScore must be non-negative")));

        // Missing movement score
        java.util.Map<String, Object> metadata2 = new java.util.HashMap<>();
        metadata2.put("movementType", "body-movement");
        AiEventRequest event2 = new AiEventRequest("evt-move-bad-2", "movement", Instant.now(), camera.getId(), person.getId(), "1", metadata2);

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event2)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("movementScore is required")));
    }

    @Test
    void testMovementAPIsAndAuthorization() throws Exception {
        // Setup initial completed session and 2 movement logs
        SleepSession session = new SleepSession(null, person.getId(), camera.getId(), Instant.parse("2026-08-12T19:30:00Z"), 
                Instant.parse("2026-08-12T20:30:00Z"), 3600L, SleepSessionStatus.COMPLETED.name(), "evt-sleep-001", "evt-wake-001", 2, Instant.now(), Instant.now());
        session = sleepSessionRepository.save(session);

        MovementLog log1 = new MovementLog(null, "m1", person.getId(), camera.getId(), session.getId(), 
                Instant.parse("2026-08-12T19:40:00Z"), 0.30, "body-movement", null, Instant.now());
        MovementLog log2 = new MovementLog(null, "m2", person.getId(), camera.getId(), session.getId(), 
                Instant.parse("2026-08-12T19:50:00Z"), 0.50, "body-movement", null, Instant.now());
        movementLogRepository.save(log1);
        movementLogRepository.save(log2);

        // 1. Get movements by session (Caretaker 1 - Authorized)
        mockMvc.perform(get("/api/sleep-sessions/" + session.getId() + "/movements")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data", hasSize(2)));

        // 2. Get movements by session (Caretaker 2 - Access Denied)
        mockMvc.perform(get("/api/sleep-sessions/" + session.getId() + "/movements")
                        .header("Authorization", "Bearer " + otherCaretakerToken))
                .andExpect(status().isForbidden());

        // 3. Get movements by session (Admin - Authorized)
        mockMvc.perform(get("/api/sleep-sessions/" + session.getId() + "/movements")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        // 4. Get person movements
        mockMvc.perform(get("/api/persons/" + person.getId() + "/movements")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data", hasSize(2)));

        // 5. Get session movement summary
        mockMvc.perform(get("/api/sleep-sessions/" + session.getId() + "/movement-summary")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.sleepSessionId", is(session.getId())))
                .andExpect(jsonPath("$.data.totalMovements", is(2)))
                .andExpect(jsonPath("$.data.interruptionCount", is(2)))
                .andExpect(jsonPath("$.data.averageMovementScore", is(0.40)))
                .andExpect(jsonPath("$.data.maximumMovementScore", is(0.50)))
                .andExpect(jsonPath("$.data.firstMovementTime", is("2026-08-12T19:40:00Z")))
                .andExpect(jsonPath("$.data.lastMovementTime", is("2026-08-12T19:50:00Z")));
    }
}

package com.sleepguardian;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sleepguardian.ai.client.AiServiceClient;
import com.sleepguardian.ai.client.AiServiceException;
import com.sleepguardian.ai.dto.AiCameraStatusResponse;
import com.sleepguardian.ai.dto.AiResponse;
import com.sleepguardian.entity.*;
import com.sleepguardian.event.dto.AiEventRequest;
import com.sleepguardian.event.entity.AiEvent;
import com.sleepguardian.event.repository.AiEventRepository;
import com.sleepguardian.repository.*;
import com.sleepguardian.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class AiIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CameraRepository cameraRepository;

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private SleepSessionRepository sleepSessionRepository;

    @Autowired
    private AlertRepository alertRepository;

    @Autowired
    private AiEventRepository aiEventRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AiServiceClient aiServiceClient;

    @Value("${ai.service.secret:development-secret-key-change-me}")
    private String aiServiceSecret;

    private String caretakerToken;

    @BeforeEach
    void setUp() {
        aiEventRepository.deleteAll();
        alertRepository.deleteAll();
        sleepSessionRepository.deleteAll();
        cameraRepository.deleteAll();
        personRepository.deleteAll();
        userRepository.deleteAll();

        User user = new User(null, "Caretaker", "caretaker@example.com", passwordEncoder.encode("Pass@123"), "CARETAKER", Instant.now(), Instant.now());
        user = userRepository.save(user);
        caretakerToken = jwtService.generateToken(user.getEmail(), "CARETAKER");

        // Create Person for event validations
        Person person = new Person();
        person.setId("person-123");
        person.setName("John Doe");
        person.setAge(75);
        person.setGender("MALE");
        person.setRoom("Room 101");
        person.setBed("Bed A");
        person.setCaretakerId(user.getId());
        person.setFaceRegistrationStatus("REGISTERED");
        person.setAiPersonId("ai-john");
        person.setCreatedAt(Instant.now());
        person.setUpdatedAt(Instant.now());
        personRepository.save(person);

        // Create Camera for event validations
        Camera camera = new Camera("cam-001", "Camera 001", "videos/test1.mp4", "ONLINE", Instant.now(), Instant.now());
        cameraRepository.save(camera);
    }

    // --- PART 1: Camera Controls ---

    @Test
    void testStartCameraSuccess() throws Exception {
        Mockito.when(aiServiceClient.startCamera(eq("cam-001"), any()))
                .thenReturn(new AiResponse(true, "Started successfully", "cam-001", "RUNNING"));

        mockMvc.perform(post("/api/cameras/cam-001/start")
                        .header("Authorization", "Bearer " + caretakerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"source\": \"videos/test1.mp4\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.status", is("RUNNING")));

        Camera camera = cameraRepository.findById("cam-001").orElseThrow();
        assertEquals("ONLINE", camera.getStatus());
    }

    @Test
    void testStopCameraSuccess() throws Exception {
        Camera camera = new Camera("cam-001", "Camera 001", "videos/test1.mp4", "ONLINE", Instant.now(), Instant.now());
        cameraRepository.save(camera);

        Mockito.when(aiServiceClient.stopCamera(eq("cam-001")))
                .thenReturn(new AiResponse(true, "Stopped successfully", "cam-001", "OFFLINE"));

        mockMvc.perform(post("/api/cameras/cam-001/stop")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        Camera updated = cameraRepository.findById("cam-001").orElseThrow();
        assertEquals("OFFLINE", updated.getStatus());
    }

    @Test
    void testGetCameraStatus() throws Exception {
        Mockito.when(aiServiceClient.getCameraStatus(eq("cam-001")))
                .thenReturn(new AiCameraStatusResponse("cam-001", "RUNNING", 30.0, 1500));

        mockMvc.perform(get("/api/cameras/cam-001/ai-status")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("RUNNING")))
                .andExpect(jsonPath("$.data.fps", is(30.0)))
                .andExpect(jsonPath("$.data.frame_count", is(1500)));
    }

    @Test
    void testAiServiceUnavailable() throws Exception {
        Mockito.when(aiServiceClient.startCamera(eq("cam-001"), any()))
                .thenThrow(new AiServiceException("FastAPI is offline"));

        mockMvc.perform(post("/api/cameras/cam-001/start")
                        .header("Authorization", "Bearer " + caretakerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"source\": \"videos/test1.mp4\"}"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("FastAPI is offline")));

        Camera camera = cameraRepository.findById("cam-001").orElseThrow();
        assertEquals("OFFLINE", camera.getStatus());
    }

    // --- PART 2: Events Validation ---

    @Test
    void testEventAuthMissingSecret() throws Exception {
        AiEventRequest event = new AiEventRequest("evt-001", "sleep-start", Instant.now(), "cam-001", "person-123", "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testEventAuthInvalidSecret() throws Exception {
        AiEventRequest event = new AiEventRequest("evt-001", "sleep-start", Instant.now(), "cam-001", "person-123", "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", "invalid-key")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testEventInvalidFields() throws Exception {
        // Missing eventId, invalid eventType
        AiEventRequest event = new AiEventRequest("", "invalid-event-type", Instant.now(), "cam-001", "person-123", "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void testSleepStartEventSuccess() throws Exception {
        Instant startTime = Instant.parse("2026-08-12T19:30:15Z");
        AiEventRequest event = new AiEventRequest("evt-001", "sleep-start", startTime, "cam-001", "person-123", "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.duplicate", is(false)));

        // Verify Event stored
        List<AiEvent> dbEvents = aiEventRepository.findAll();
        assertEquals(1, dbEvents.size());
        assertEquals("evt-001", dbEvents.get(0).getEventId());

        // Verify SleepSession started
        List<SleepSession> sessions = sleepSessionRepository.findAll();
        assertEquals(1, sessions.size());
        SleepSession session = sessions.get(0);
        assertEquals("person-123", session.getPersonId());
        assertEquals("IN_PROGRESS", session.getStatus());
        assertEquals(startTime, session.getSleepStart());
    }

    @Test
    void testWakeUpEventSuccess() throws Exception {
        // Create active sleep session
        Instant startTime = Instant.parse("2026-08-12T19:30:15Z");
        SleepSession session = new SleepSession(null, "person-123", "cam-001", startTime, null, null, "IN_PROGRESS", "evt-sleep-001", null, Instant.now(), Instant.now());
        sleepSessionRepository.save(session);

        Instant wakeTime = Instant.parse("2026-08-12T19:40:15Z"); // 10 minutes later = 600 seconds
        AiEventRequest event = new AiEventRequest("evt-002", "wake-up", wakeTime, "cam-001", "person-123", "1", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk());

        // Verify SleepSession completed
        List<SleepSession> sessions = sleepSessionRepository.findAll();
        assertEquals(1, sessions.size());
        SleepSession updated = sessions.get(0);
        assertEquals("COMPLETED", updated.getStatus());
        assertEquals(wakeTime, updated.getWakeTime());
        assertEquals(600L, updated.getDurationSeconds());
    }

    @Test
    void testUnknownPersonEventAlerts() throws Exception {
        AiEventRequest event = new AiEventRequest("evt-003", "unknown-person", Instant.now(), "cam-001", null, "5", new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk());

        List<Alert> alerts = alertRepository.findAll();
        assertEquals(1, alerts.size());
        assertEquals("UNKNOWN_PERSON", alerts.get(0).getType());
        assertEquals("cam-001", alerts.get(0).getCameraId());
        assertEquals("evt-003", alerts.get(0).getEventId());
    }

    @Test
    void testCameraOfflineEventAndAlert() throws Exception {
        Camera camera = new Camera("cam-001", "Camera 001", "videos/test1.mp4", "ONLINE", Instant.now(), Instant.now());
        cameraRepository.save(camera);

        AiEventRequest event = new AiEventRequest("evt-004", "camera-offline", Instant.now(), "cam-001", null, null, new HashMap<>());

        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk());

        // Verify Camera Offline
        Camera updatedCam = cameraRepository.findById("cam-001").orElseThrow();
        assertEquals("OFFLINE", updatedCam.getStatus());

        // Verify Alert Created
        List<Alert> alerts = alertRepository.findAll();
        assertEquals(1, alerts.size());
        assertEquals("CAMERA_OFFLINE", alerts.get(0).getType());
    }

    @Test
    void testDuplicateEventProtection() throws Exception {
        java.util.Map<String, Object> metadata = new java.util.HashMap<>();
        metadata.put("movementScore", 0.25);
        metadata.put("movementType", "body-movement");
        AiEventRequest event = new AiEventRequest("evt-111", "movement", Instant.now(), "cam-001", "person-123", "1", metadata);

        // First request -> Processed
        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicate", is(false)));

        // Second request -> Rejected as duplicate (idempotent)
        mockMvc.perform(post("/api/ai/events")
                        .header("X-AI-Service-Key", aiServiceSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(event)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicate", is(true)))
                .andExpect(jsonPath("$.message", containsString("Event already processed")));

        // Verify only 1 record stored
        assertEquals(1, aiEventRepository.findAll().size());
    }
}

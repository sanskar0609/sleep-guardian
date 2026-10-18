package com.sleepguardian;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sleepguardian.entity.*;
import com.sleepguardian.dto.*;
import com.sleepguardian.repository.*;
import com.sleepguardian.service.DailyReportService;
import com.sleepguardian.scheduler.DailyReportScheduler;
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
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
public class DailyReportIntegrationTests {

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
    private DailyReportRepository dailyReportRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DailyReportService dailyReportService;

    @Autowired
    private DailyReportScheduler dailyReportScheduler;

    @Value("${sleepguardian.timezone:Asia/Kolkata}")
    private String timezone;

    private String caretakerToken;
    private String otherCaretakerToken;
    private String adminToken;

    private Person person;
    private Person otherPerson;
    private Camera camera;

    @BeforeEach
    void setUp() {
        dailyReportRepository.deleteAll();
        sleepSessionRepository.deleteAll();
        movementLogRepository.deleteAll();
        personRepository.deleteAll();
        cameraRepository.deleteAll();
        userRepository.deleteAll();

        // 1. Setup Users
        User caretaker = new User(null, "Caretaker One", "ct1@example.com", passwordEncoder.encode("Password@123"), "CARETAKER", Instant.now(), Instant.now());
        caretaker = userRepository.save(caretaker);
        caretakerToken = jwtService.generateToken(caretaker.getEmail(), "CARETAKER");

        User otherCaretaker = new User(null, "Caretaker Two", "ct2@example.com", passwordEncoder.encode("Password@123"), "CARETAKER", Instant.now(), Instant.now());
        otherCaretaker = userRepository.save(otherCaretaker);
        otherCaretakerToken = jwtService.generateToken(otherCaretaker.getEmail(), "CARETAKER");

        User admin = new User(null, "Admin", "admin@example.com", passwordEncoder.encode("Password@123"), "ADMIN", Instant.now(), Instant.now());
        admin = userRepository.save(admin);
        adminToken = jwtService.generateToken(admin.getEmail(), "ADMIN");

        // 2. Setup Persons (person managed by caretaker, otherPerson managed by otherCaretaker)
        person = new Person();
        person.setName("Person A");
        person.setAge(75);
        person.setGender("MALE");
        person.setRoom("101");
        person.setBed("A");
        person.setGuardianName("Guardian A");
        person.setGuardianContact("+919999999991");
        person.setCaretakerId(caretaker.getId());
        person.setCreatedAt(Instant.now());
        person.setUpdatedAt(Instant.now());
        person = personRepository.save(person);

        otherPerson = new Person();
        otherPerson.setName("Person B");
        otherPerson.setAge(80);
        otherPerson.setGender("FEMALE");
        otherPerson.setRoom("102");
        otherPerson.setBed("B");
        otherPerson.setGuardianName("Guardian B");
        otherPerson.setGuardianContact("+919999999992");
        otherPerson.setCaretakerId(otherCaretaker.getId());
        otherPerson.setCreatedAt(Instant.now());
        otherPerson.setUpdatedAt(Instant.now());
        otherPerson = personRepository.save(otherPerson);

        // 3. Setup Camera
        camera = new Camera("cam-101", "Camera 101", "videos/test1.mp4", "ONLINE", Instant.now(), Instant.now());
        camera = cameraRepository.save(camera);
    }

    @Test
    void testDailyReportCalculationsAndE2E() throws Exception {
        ZoneId zoneId = ZoneId.of(timezone);
        String dateStr = "2026-08-13";

        // Convert target times to Instants under configured timezone
        Instant start1 = LocalDate.parse(dateStr).atTime(22, 30).atZone(zoneId).toInstant();
        Instant end1 = LocalDate.parse(dateStr).plusDays(1).atTime(6, 30).atZone(zoneId).toInstant(); // Cross-midnight session

        // Completed Session 1 (480 minutes duration)
        SleepSession session1 = new SleepSession(null, person.getId(), camera.getId(), start1, end1, 28800L, 
                "COMPLETED", "evt-sleep-01", "evt-wake-01", 3, Instant.now(), Instant.now());
        session1 = sleepSessionRepository.save(session1);

        // Movement logs associated with session 1
        MovementLog log1 = new MovementLog(null, "m1", person.getId(), camera.getId(), session1.getId(), 
                start1.plusSeconds(3600), 0.35, "body-movement", null, Instant.now());
        MovementLog log2 = new MovementLog(null, "m2", person.getId(), camera.getId(), session1.getId(), 
                start1.plusSeconds(7200), 0.15, "body-movement", null, Instant.now());
        movementLogRepository.save(log1);
        movementLogRepository.save(log2);

        // 1. Generate report manually via endpoint
        mockMvc.perform(post("/api/persons/" + person.getId() + "/reports/" + dateStr + "/generate")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.personId", is(person.getId())))
                .andExpect(jsonPath("$.data.date", is(dateStr)))
                .andExpect(jsonPath("$.data.durationMinutes", is(480)))
                .andExpect(jsonPath("$.data.interruptions", is(3)))
                .andExpect(jsonPath("$.data.movementAvg", is(0.25))) // (0.35 + 0.15) / 2
                .andExpect(jsonPath("$.data.efficiencyPct", is(100.0))); // Time asleep = 480, Time in Bed = 480

        // Verify MongoDB persistence
        Optional<DailyReport> savedReport = dailyReportRepository.findByPersonIdAndDate(person.getId(), dateStr);
        assertTrue(savedReport.isPresent());
        assertEquals(480L, savedReport.get().getDurationMinutes());
        assertEquals(3L, savedReport.get().getInterruptions());
        assertEquals(0.25, savedReport.get().getMovementAvg());

        // 2. Retrieve report via GET endpoint
        mockMvc.perform(get("/api/persons/" + person.getId() + "/reports/" + dateStr)
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.durationMinutes", is(480)));

        // 3. Retrieve all person reports
        mockMvc.perform(get("/api/persons/" + person.getId() + "/reports")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data", hasSize(1)));

        // 4. Test duplicate prevention (idempotency - regeneration updates report)
        // Add another completed session (60 minutes) to same date D
        Instant start2 = LocalDate.parse(dateStr).atTime(12, 0).atZone(zoneId).toInstant();
        Instant end2 = LocalDate.parse(dateStr).atTime(13, 0).atZone(zoneId).toInstant();
        SleepSession session2 = new SleepSession(null, person.getId(), camera.getId(), start2, end2, 3600L, 
                "COMPLETED", "evt-sleep-02", "evt-wake-02", 1, Instant.now(), Instant.now());
        sleepSessionRepository.save(session2);

        // Regenerate report
        mockMvc.perform(post("/api/persons/" + person.getId() + "/reports/" + dateStr + "/generate")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.durationMinutes", is(540))) // 480 + 60
                .andExpect(jsonPath("$.data.interruptions", is(4))); // 3 + 1

        // Verify only 1 report exists in DB
        assertEquals(1, dailyReportRepository.findByPersonId(person.getId()).size());
    }

    @Test
    void testZeroTimeInBedHandling() {
        // Person with zero completed sleep sessions
        DailyReportResponse res = dailyReportService.generateReport(person.getId(), "2026-08-13");
        assertEquals(0L, res.getDurationMinutes());
        assertEquals(0L, res.getInterruptions());
        assertEquals(0.0, res.getEfficiencyPct());
        assertEquals(0.0, res.getMovementAvg());
    }

    @Test
    void testCrossMidnightSessionAssignment() {
        ZoneId zoneId = ZoneId.of(timezone);
        String dateStr = "2026-08-13";

        // Session starts Aug 13 23:00, wake Aug 14 06:00
        Instant sleepStart = LocalDate.parse(dateStr).atTime(23, 0).atZone(zoneId).toInstant();
        Instant wakeTime = LocalDate.parse(dateStr).plusDays(1).atTime(6, 0).atZone(zoneId).toInstant();

        SleepSession crossSession = new SleepSession(null, person.getId(), camera.getId(), sleepStart, wakeTime, 25200L, 
                "COMPLETED", "evt-s", "evt-w", 0, Instant.now(), Instant.now());
        sleepSessionRepository.save(crossSession);

        // Report on target date Aug 13 should pick up this session
        DailyReportResponse rep = dailyReportService.generateReport(person.getId(), "2026-08-13");
        assertEquals(420L, rep.getDurationMinutes());

        // Report on next date Aug 14 should NOT pick up this session (as it was assigned to sleepStart date Aug 13)
        DailyReportResponse repNext = dailyReportService.generateReport(person.getId(), "2026-08-14");
        assertEquals(0L, repNext.getDurationMinutes());
    }

    @Test
    void testIncompleteSessionsAndNegativeDuration() {
        ZoneId zoneId = ZoneId.of(timezone);
        String dateStr = "2026-08-13";

        // Incomplete session (status IN_PROGRESS, wakeTime null)
        Instant sleepStart1 = LocalDate.parse(dateStr).atTime(10, 0).atZone(zoneId).toInstant();
        SleepSession incomplete = new SleepSession(null, person.getId(), camera.getId(), sleepStart1, null, null, 
                "IN_PROGRESS", "evt-s1", null, 1, Instant.now(), Instant.now());
        sleepSessionRepository.save(incomplete);

        // Completed session with invalid/negative duration (sleepStart after wakeTime)
        Instant sleepStart2 = LocalDate.parse(dateStr).atTime(15, 0).atZone(zoneId).toInstant();
        Instant wakeTime2 = LocalDate.parse(dateStr).atTime(14, 0).atZone(zoneId).toInstant();
        SleepSession negativeDur = new SleepSession(null, person.getId(), camera.getId(), sleepStart2, wakeTime2, -3600L, 
                "COMPLETED", "evt-s2", "evt-w2", 2, Instant.now(), Instant.now());
        sleepSessionRepository.save(negativeDur);

        DailyReportResponse report = dailyReportService.generateReport(person.getId(), dateStr);
        assertEquals(0L, report.getDurationMinutes()); // Incomplete and negative duration sessions contribute 0
        assertEquals(3L, report.getInterruptions()); // Both sessions' interruptions counted (1 + 2)
    }

    @Test
    void testMissingPersonAndReportHandling() throws Exception {
        mockMvc.perform(get("/api/persons/non-existent-person/reports/2026-08-13")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Person not found")));

        mockMvc.perform(get("/api/persons/" + person.getId() + "/reports/2026-08-13")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Daily report not found")));
    }

    @Test
    void testAuthorizationAndRoleAccess() throws Exception {
        ZoneId zoneId = ZoneId.of(timezone);
        String dateStr = "2026-08-13";
        DailyReport report = new DailyReport(null, person.getId(), dateStr, 420L, 2L, 0.20, 90.0, Instant.now(), Instant.now());
        dailyReportRepository.save(report);

        // 1. Authorized Caretaker of Person A
        mockMvc.perform(get("/api/persons/" + person.getId() + "/reports/" + dateStr)
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk());

        // 2. Unauthorized Caretaker trying to access Person A's report -> 403 Forbidden
        mockMvc.perform(get("/api/persons/" + person.getId() + "/reports/" + dateStr)
                        .header("Authorization", "Bearer " + otherCaretakerToken))
                .andExpect(status().isForbidden());

        // 3. Admin accessing Person A's report -> 200 OK
        mockMvc.perform(get("/api/persons/" + person.getId() + "/reports/" + dateStr)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // 4. Unauthenticated request -> 401 Unauthorized
        mockMvc.perform(get("/api/persons/" + person.getId() + "/reports/" + dateStr))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testSchedulerTriggerAndMultiplePersons() {
        dailyReportScheduler.generateDailyReports();
        
        // Assert that reports were attempted to be processed (they might result in 0 duration reports since no sessions exist, but MongoDB contains reports)
        List<DailyReport> allReports = dailyReportRepository.findAll();
        assertEquals(2, allReports.size()); // Created default empty reports for person and otherPerson
    }

    @Test
    void testFacilityDailyReportsEndpoint() throws Exception {
        String dateStr = "2026-08-13";
        DailyReport r1 = new DailyReport(null, person.getId(), dateStr, 480L, 2L, 0.20, 95.0, Instant.now(), Instant.now());
        DailyReport r2 = new DailyReport(null, otherPerson.getId(), dateStr, 360L, 4L, 0.30, 85.0, Instant.now(), Instant.now());
        dailyReportRepository.saveAll(List.of(r1, r2));

        // 1. Caretaker One accesses facility daily reports -> only sees their managed Person A
        mockMvc.perform(get("/api/reports/daily")
                        .param("date", dateStr)
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.totalResidents", is(1)))
                .andExpect(jsonPath("$.data.monitoredResidents", is(1)))
                .andExpect(jsonPath("$.data.averageSleepMinutes", is(480.0)))
                .andExpect(jsonPath("$.data.residents[0].personId", is(person.getId())));

        // 2. Admin accesses facility daily reports -> sees both Person A and Person B
        mockMvc.perform(get("/api/reports/daily")
                        .param("date", dateStr)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.totalResidents", is(2)))
                .andExpect(jsonPath("$.data.monitoredResidents", is(2)))
                .andExpect(jsonPath("$.data.averageSleepMinutes", is(420.0))) // (480 + 360) / 2
                .andExpect(jsonPath("$.data.averageEfficiencyPct", is(90.0))); // (95 + 85) / 2

        // 3. Batch generate facility daily reports
        mockMvc.perform(post("/api/reports/daily/generate")
                        .param("date", dateStr)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        // 4. Unauthorized
        mockMvc.perform(get("/api/reports/daily").param("date", dateStr))
                .andExpect(status().isUnauthorized());
    }
}

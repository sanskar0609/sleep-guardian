package com.sleepguardian;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sleepguardian.entity.*;
import com.sleepguardian.dto.*;
import com.sleepguardian.repository.*;
import com.sleepguardian.service.MonthlyReportService;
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
public class MonthlyReportIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private DailyReportRepository dailyReportRepository;

    @Autowired
    private SleepSessionRepository sleepSessionRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private MonthlyReportService monthlyReportService;

    @Value("${sleepguardian.timezone:Asia/Kolkata}")
    private String timezone;

    private String caretakerToken;
    private String otherCaretakerToken;
    private String adminToken;

    private Person person;
    private Person otherPerson;

    @BeforeEach
    void setUp() {
        dailyReportRepository.deleteAll();
        sleepSessionRepository.deleteAll();
        personRepository.deleteAll();
        userRepository.deleteAll();

        // 1. Setup Caretakers, Admin
        User caretaker = new User(null, "Caretaker A", "cta@example.com", passwordEncoder.encode("Password@123"), "CARETAKER", Instant.now(), Instant.now());
        caretaker = userRepository.save(caretaker);
        caretakerToken = jwtService.generateToken(caretaker.getEmail(), "CARETAKER");

        User otherCaretaker = new User(null, "Caretaker B", "ctb@example.com", passwordEncoder.encode("Password@123"), "CARETAKER", Instant.now(), Instant.now());
        otherCaretaker = userRepository.save(otherCaretaker);
        otherCaretakerToken = jwtService.generateToken(otherCaretaker.getEmail(), "CARETAKER");

        User admin = new User(null, "Admin User", "ad@example.com", passwordEncoder.encode("Password@123"), "ADMIN", Instant.now(), Instant.now());
        admin = userRepository.save(admin);
        adminToken = jwtService.generateToken(admin.getEmail(), "ADMIN");

        // 2. Setup Persons
        person = new Person();
        person.setName("Rahul Sharma");
        person.setAge(75);
        person.setGender("MALE");
        person.setRoom("101");
        person.setBed("A");
        person.setGuardianName("Amit Sharma");
        person.setGuardianContact("+919999999991");
        person.setCaretakerId(caretaker.getId());
        person.setCreatedAt(Instant.now());
        person.setUpdatedAt(Instant.now());
        person = personRepository.save(person);

        otherPerson = new Person();
        otherPerson.setName("Suresh Patel");
        otherPerson.setAge(80);
        otherPerson.setGender("MALE");
        otherPerson.setRoom("102");
        otherPerson.setBed("B");
        otherPerson.setGuardianName("Amit Patel");
        otherPerson.setGuardianContact("+919999999992");
        otherPerson.setCaretakerId(otherCaretaker.getId());
        otherPerson.setCreatedAt(Instant.now());
        otherPerson.setUpdatedAt(Instant.now());
        otherPerson = personRepository.save(otherPerson);
    }

    @Test
    void testMonthlyReportCalculationsAndTrends() throws Exception {
        // Insert daily reports for person in August 2026
        // 5 reports to check calculations
        DailyReport r1 = new DailyReport(null, person.getId(), "2026-08-05", 400L, 2L, 0.20, 90.0, Instant.now(), Instant.now());
        DailyReport r2 = new DailyReport(null, person.getId(), "2026-08-10", 420L, 3L, 0.30, 95.0, Instant.now(), Instant.now());
        DailyReport r3 = new DailyReport(null, person.getId(), "2026-08-15", 380L, 4L, 0.25, 85.0, Instant.now(), Instant.now());
        DailyReport r4 = new DailyReport(null, person.getId(), "2026-08-20", 450L, 2L, 0.10, 100.0, Instant.now(), Instant.now());
        DailyReport r5 = new DailyReport(null, person.getId(), "2026-08-25", 470L, 1L, 0.15, 98.0, Instant.now(), Instant.now());
        
        dailyReportRepository.saveAll(List.of(r1, r2, r3, r4, r5));

        // Seed sleep sessions to check clock time calculations
        ZoneId zoneId = ZoneId.of(timezone);
        Instant sleep1 = LocalDate.of(2026, 8, 5).atTime(22, 30).atZone(zoneId).toInstant();
        Instant wake1 = LocalDate.of(2026, 8, 6).atTime(6, 30).atZone(zoneId).toInstant();
        SleepSession s1 = new SleepSession(null, person.getId(), "cam-101", sleep1, wake1, 28800L, "COMPLETED", "evt-s1", "evt-w1", 2, Instant.now(), Instant.now());

        Instant sleep2 = LocalDate.of(2026, 8, 20).atTime(23, 30).atZone(zoneId).toInstant();
        Instant wake2 = LocalDate.of(2026, 8, 21).atTime(7, 30).atZone(zoneId).toInstant();
        SleepSession s2 = new SleepSession(null, person.getId(), "cam-101", sleep2, wake2, 28800L, "COMPLETED", "evt-s2", "evt-w2", 2, Instant.now(), Instant.now());

        sleepSessionRepository.saveAll(List.of(s1, s2));

        // 1. GET Monthly Report via Param endpoint
        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports")
                        .param("year", "2026")
                        .param("month", "8")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.personId", is(person.getId())))
                .andExpect(jsonPath("$.data.year", is(2026)))
                .andExpect(jsonPath("$.data.month", is(8)))
                .andExpect(jsonPath("$.data.monthName", is("August")))
                .andExpect(jsonPath("$.data.daysWithSleepData", is(5)))
                .andExpect(jsonPath("$.data.averageSleepMinutes", is(424.0))) // (400+420+380+450+470)/5 = 2120 / 5 = 424.0
                .andExpect(jsonPath("$.data.maximumSleepMinutes", is(470)))
                .andExpect(jsonPath("$.data.minimumSleepMinutes", is(380)))
                .andExpect(jsonPath("$.data.averageSleepTime", is("23:00"))) // average of 22:30 and 23:30
                .andExpect(jsonPath("$.data.averageWakeTime", is("07:00"))) // average of 06:30 and 07:30
                .andExpect(jsonPath("$.data.averageInterruptions", is(2.4))) // (2+3+4+2+1)/5 = 2.4
                .andExpect(jsonPath("$.data.averageMovement", is(0.20))) // (0.20+0.30+0.25+0.10+0.15)/5 = 1.00 / 5 = 0.20
                .andExpect(jsonPath("$.data.averageEfficiencyPct", is(93.6))) // (90+95+85+100+98)/5 = 468 / 5 = 93.6
                .andExpect(jsonPath("$.data.trend", is("IMPROVING"))); // first half avg: (400+420+380)/3 = 400.0, second half avg: (450+470)/2 = 460.0. 460 - 400 = 60 >= 15 threshold.

        // 2. GET Monthly Report via Path endpoint
        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2026/8")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.averageSleepMinutes", is(424.0)));
    }

    @Test
    void testTrendClassificationStableAndDeclining() throws Exception {
        // Trend = DECLINING
        DailyReport r1 = new DailyReport(null, person.getId(), "2026-08-05", 450L, 2L, 0.20, 90.0, Instant.now(), Instant.now());
        DailyReport r2 = new DailyReport(null, person.getId(), "2026-08-25", 380L, 1L, 0.15, 98.0, Instant.now(), Instant.now());
        dailyReportRepository.saveAll(List.of(r1, r2));

        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2026/8")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.trend", is("DECLINING"))); // 380 - 450 = -70 <= -15 threshold

        // Trend = STABLE
        dailyReportRepository.deleteAll();
        DailyReport r3 = new DailyReport(null, person.getId(), "2026-08-05", 400L, 2L, 0.20, 90.0, Instant.now(), Instant.now());
        DailyReport r4 = new DailyReport(null, person.getId(), "2026-08-25", 405L, 1L, 0.15, 98.0, Instant.now(), Instant.now());
        dailyReportRepository.saveAll(List.of(r3, r4));

        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2026/8")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.trend", is("STABLE"))); // 405 - 400 = 5. threshold is 15.
    }

    @Test
    void testMonthAndPersonBoundaries() throws Exception {
        // Month Boundary Checks
        DailyReport july = new DailyReport(null, person.getId(), "2026-07-31", 500L, 1L, 0.1, 95.0, Instant.now(), Instant.now());
        DailyReport august = new DailyReport(null, person.getId(), "2026-08-01", 400L, 1L, 0.1, 95.0, Instant.now(), Instant.now());
        DailyReport sept = new DailyReport(null, person.getId(), "2026-09-01", 600L, 1L, 0.1, 95.0, Instant.now(), Instant.now());
        dailyReportRepository.saveAll(List.of(july, august, sept));

        // Person Isolation Checks
        DailyReport otherUserAug = new DailyReport(null, otherPerson.getId(), "2026-08-05", 550L, 1L, 0.1, 95.0, Instant.now(), Instant.now());
        dailyReportRepository.save(otherUserAug);

        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2026/8")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.daysWithSleepData", is(1)))
                .andExpect(jsonPath("$.data.averageSleepMinutes", is(400.0))); // July and Sept and otherPerson ignored
    }

    @Test
    void testLeapYearAndFebruaryHandling() throws Exception {
        // Feb 2024 (Leap Year)
        DailyReport rLeap = new DailyReport(null, person.getId(), "2024-02-29", 420L, 2L, 0.20, 90.0, Instant.now(), Instant.now());
        dailyReportRepository.save(rLeap);

        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2024/2")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.daysWithSleepData", is(1)))
                .andExpect(jsonPath("$.data.averageSleepMinutes", is(420.0)));
    }

    @Test
    void testEmptyMonthHandling() throws Exception {
        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2026/8")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.daysWithSleepData", is(0)))
                .andExpect(jsonPath("$.data.averageSleepMinutes", is(0.0)))
                .andExpect(jsonPath("$.data.trend", is("STABLE")));
    }

    @Test
    void testInvalidParameters() throws Exception {
        // Month = 13
        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2026/13")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Month must be between 1 and 12")));

        // Month = 0
        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2026/0")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isBadRequest());

        // Year = -10
        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/-10/8")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isBadRequest());
    }

    @Test
    void testAuthorizationSecurity() throws Exception {
        // Caretaker B tries to access Caretaker A's person report -> 403
        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2026/8")
                        .header("Authorization", "Bearer " + otherCaretakerToken))
                .andExpect(status().isForbidden());

        // Admin tries to access Caretaker A's person report -> 200
        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2026/8")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // Anonymous access -> 401
        mockMvc.perform(get("/api/persons/" + person.getId() + "/monthly-reports/2026/8"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testFacilityMonthlyReportsEndpoint() throws Exception {
        DailyReport r1 = new DailyReport(null, person.getId(), "2026-08-05", 420L, 2L, 0.20, 95.0, Instant.now(), Instant.now());
        DailyReport r2 = new DailyReport(null, otherPerson.getId(), "2026-08-05", 480L, 1L, 0.15, 90.0, Instant.now(), Instant.now());
        dailyReportRepository.saveAll(List.of(r1, r2));

        // Caretaker One only sees Person A
        mockMvc.perform(get("/api/reports/monthly")
                        .param("year", "2026")
                        .param("month", "8")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.totalResidents", is(1)))
                .andExpect(jsonPath("$.data.activeResidents", is(1)))
                .andExpect(jsonPath("$.data.averageSleepMinutes", is(420.0)));

        // Admin sees both Person A and Person B
        mockMvc.perform(get("/api/reports/monthly")
                        .param("year", "2026")
                        .param("month", "8")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.totalResidents", is(2)))
                .andExpect(jsonPath("$.data.activeResidents", is(2)))
                .andExpect(jsonPath("$.data.averageSleepMinutes", is(450.0))); // (420 + 480) / 2
    }
}

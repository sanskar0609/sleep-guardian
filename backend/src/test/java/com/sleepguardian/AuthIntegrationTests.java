package com.sleepguardian;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sleepguardian.dto.*;
import com.sleepguardian.entity.User;
import com.sleepguardian.repository.UserRepository;
import com.sleepguardian.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class AuthIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
    }

    @Test
    void contextLoads() {
        // Test 1: Application startup
        assertNotNull(userRepository);
    }

    @Test
    void testRegistrationSuccess() throws Exception {
        RegisterRequest request = new RegisterRequest("Rahul", "rahul@example.com", "Password@123", "CARETAKER");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.message", containsString("registered successfully")))
                .andExpect(jsonPath("$.data.email", is("rahul@example.com")))
                .andExpect(jsonPath("$.data.role", is("CARETAKER")))
                .andExpect(jsonPath("$.data.password").doesNotExist()); // NEVER return password

        // Test 2: MongoDB connection & BCrypt hashing
        User savedUser = userRepository.findByEmail("rahul@example.com").orElse(null);
        assertNotNull(savedUser);
        assertTrue(passwordEncoder.matches("Password@123", savedUser.getPassword()));
        assertNotEquals("Password@123", savedUser.getPassword()); // BCrypt hashing check
    }

    @Test
    void testDuplicateEmailRejection() throws Exception {
        User user = new User(null, "Rahul", "rahul@example.com", passwordEncoder.encode("Password@123"), "CARETAKER", Instant.now(), Instant.now());
        userRepository.save(user);

        RegisterRequest request = new RegisterRequest("Rahul Duplicate", "rahul@example.com", "Password@123", "CARETAKER");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict()) // 409
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("already registered")));
    }

    @Test
    void testLoginSuccess() throws Exception {
        User user = new User(null, "Rahul", "rahul@example.com", passwordEncoder.encode("Password@123"), "CARETAKER", Instant.now(), Instant.now());
        userRepository.save(user);

        LoginRequest request = new LoginRequest("rahul@example.com", "Password@123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.token", notNullValue()))
                .andExpect(jsonPath("$.data.tokenType", is("Bearer")))
                .andExpect(jsonPath("$.data.user.email", is("rahul@example.com")));
    }

    @Test
    void testLoginInvalidPassword() throws Exception {
        User user = new User(null, "Rahul", "rahul@example.com", passwordEncoder.encode("Password@123"), "CARETAKER", Instant.now(), Instant.now());
        userRepository.save(user);

        LoginRequest request = new LoginRequest("rahul@example.com", "WrongPassword");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized()) // 401
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Invalid email or password")));
    }

    @Test
    void testLoginUnknownUser() throws Exception {
        LoginRequest request = new LoginRequest("unknown@example.com", "Password@123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized()) // 401
                .andExpect(jsonPath("$.success", is(false)));
    }

    @Test
    void testJwtValidation() {
        String token = jwtService.generateToken("test@example.com", "ADMIN");
        assertNotNull(token);
        assertEquals("test@example.com", jwtService.extractUsername(token));
        assertEquals("ADMIN", jwtService.extractRole(token));
        assertTrue(jwtService.isTokenValid(token, "test@example.com"));
        assertFalse(jwtService.isTokenValid(token, "other@example.com"));
    }

    @Test
    void testMeEndpointAuthentication() throws Exception {
        User user = new User(null, "Rahul", "rahul@example.com", passwordEncoder.encode("Password@123"), "CARETAKER", Instant.now(), Instant.now());
        userRepository.save(user);

        String token = jwtService.generateToken("rahul@example.com", "CARETAKER");

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.email", is("rahul@example.com")))
                .andExpect(jsonPath("$.data.role", is("CARETAKER")));
    }

    @Test
    void testUnauthenticatedAccess() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success", is(false)));
    }

    @Test
    void testAdminAuthorization() throws Exception {
        String adminToken = jwtService.generateToken("admin@example.com", "ADMIN");
        String caretakerToken = jwtService.generateToken("caretaker@example.com", "CARETAKER");

        User admin = new User(null, "Admin", "admin@example.com", passwordEncoder.encode("Pass"), "ADMIN", Instant.now(), Instant.now());
        User caretaker = new User(null, "Caretaker", "caretaker@example.com", passwordEncoder.encode("Pass"), "CARETAKER", Instant.now(), Instant.now());
        userRepository.save(admin);
        userRepository.save(caretaker);

        // ADMIN accessing admin-test -> allowed
        mockMvc.perform(get("/api/auth/admin-test")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", is("ADMIN_OK")));

        // CARETAKER accessing admin-test -> forbidden (403)
        mockMvc.perform(get("/api/auth/admin-test")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Access Denied")));
    }

    @Test
    void testCaretakerAuthorization() throws Exception {
        String adminToken = jwtService.generateToken("admin@example.com", "ADMIN");
        String caretakerToken = jwtService.generateToken("caretaker@example.com", "CARETAKER");

        User admin = new User(null, "Admin", "admin@example.com", passwordEncoder.encode("Pass"), "ADMIN", Instant.now(), Instant.now());
        User caretaker = new User(null, "Caretaker", "caretaker@example.com", passwordEncoder.encode("Pass"), "CARETAKER", Instant.now(), Instant.now());
        userRepository.save(admin);
        userRepository.save(caretaker);

        // CARETAKER accessing caretaker-test -> allowed
        mockMvc.perform(get("/api/auth/caretaker-test")
                        .header("Authorization", "Bearer " + caretakerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", is("CARETAKER_OK")));

        // ADMIN accessing caretaker-test -> forbidden (403)
        mockMvc.perform(get("/api/auth/caretaker-test")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void testValidationErrors() throws Exception {
        // Blank name and invalid email
        RegisterRequest request = new RegisterRequest("", "invalid-email", "short", "CARETAKER");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest()) // 400
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", anyOf(
                        containsString("Name cannot be blank"),
                        containsString("Invalid email format"),
                        containsString("Password must be at least 6 characters")
                )));
    }
}

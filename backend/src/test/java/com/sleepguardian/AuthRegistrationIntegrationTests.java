package com.sleepguardian;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sleepguardian.dto.LoginRequest;
import com.sleepguardian.dto.RegisterRequest;
import com.sleepguardian.dto.SendOtpRequest;
import com.sleepguardian.repository.UserRepository;
import com.sleepguardian.service.OtpService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class AuthRegistrationIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private OtpService otpService;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
    }

    @Test
    void testCompleteOtpRegistrationFlowForAdminAndCaretaker() throws Exception {
        String email = "sanskartest@example.com";
        String password = "Password@123";

        // 1. Send OTP for Admin registration
        SendOtpRequest sendOtpReq = new SendOtpRequest("Sanskar Admin", email, "ADMIN");
        mockMvc.perform(post("/api/auth/send-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sendOtpReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.message", containsString("sanskarsontakke06@gmail.com")));

        // 2. Attempt registration with wrong OTP -> should fail
        RegisterRequest wrongOtpReq = new RegisterRequest("Sanskar Admin", email, password, "ADMIN", "000000");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongOtpReq)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("Invalid or expired OTP")));

        // 3. Generate a known OTP via service for deterministic test
        String validOtp = otpService.generateAndSaveOtp(email);

        // 4. Register with valid OTP and ADMIN role
        RegisterRequest validReq = new RegisterRequest("Sanskar Admin", email, password, "ADMIN", validOtp);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.token", notNullValue()))
                .andExpect(jsonPath("$.data.user.email", is(email)))
                .andExpect(jsonPath("$.data.user.role", is("ADMIN")));

        // Verify user in repository
        assertTrue(userRepository.existsByEmail(email));
        assertEquals("ADMIN", userRepository.findByEmail(email).get().getRole());

        // 5. Test login with newly registered credentials
        LoginRequest loginReq = new LoginRequest(email, password);
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.token", notNullValue()))
                .andExpect(jsonPath("$.data.user.role", is("ADMIN")));

        // 6. Test duplicate registration attempt -> should fail
        SendOtpRequest duplicateReq = new SendOtpRequest("Another", email, "CARETAKER");
        mockMvc.perform(post("/api/auth/send-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(duplicateReq)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success", is(false)));
    }
}


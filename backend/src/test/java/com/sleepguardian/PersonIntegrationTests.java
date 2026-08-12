package com.sleepguardian;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sleepguardian.ai.client.AiServiceClient;
import com.sleepguardian.ai.client.AiServiceException;
import com.sleepguardian.dto.*;
import com.sleepguardian.entity.*;
import com.sleepguardian.repository.*;
import com.sleepguardian.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

import java.time.Instant;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
public class PersonIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AiServiceClient aiServiceClient;

    private User caretaker1;
    private User caretaker2;
    private User admin;

    private String caretaker1Token;
    private String caretaker2Token;
    private String adminToken;

    @BeforeEach
    void setUp() {
        personRepository.deleteAll();
        userRepository.deleteAll();

        // Create caretakers and admin
        caretaker1 = new User(null, "Caretaker One", "ct1@example.com", passwordEncoder.encode("Pass@123"), "CARETAKER", Instant.now(), Instant.now());
        caretaker2 = new User(null, "Caretaker Two", "ct2@example.com", passwordEncoder.encode("Pass@123"), "CARETAKER", Instant.now(), Instant.now());
        admin = new User(null, "Admin User", "admin@example.com", passwordEncoder.encode("Pass@123"), "ADMIN", Instant.now(), Instant.now());

        caretaker1 = userRepository.save(caretaker1);
        caretaker2 = userRepository.save(caretaker2);
        admin = userRepository.save(admin);

        caretaker1Token = jwtService.generateToken(caretaker1.getEmail(), "CARETAKER");
        caretaker2Token = jwtService.generateToken(caretaker2.getEmail(), "CARETAKER");
        adminToken = jwtService.generateToken(admin.getEmail(), "ADMIN");
    }

    @Test
    void testCreatePersonCaretaker() throws Exception {
        CreatePersonRequest request = new CreatePersonRequest(
                "Rahul Sharma", 72, "MALE", "101", "A", "Amit Sharma", "+919876543210"
        );

        mockMvc.perform(post("/api/persons")
                        .header("Authorization", "Bearer " + caretaker1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.name", is("Rahul Sharma")))
                .andExpect(jsonPath("$.data.faceRegistrationStatus", is("PENDING")))
                .andExpect(jsonPath("$.data.faceImageCount", is(0)));

        List<Person> dbPersons = personRepository.findAll();
        assertEquals(1, dbPersons.size());
        assertEquals(caretaker1.getId(), dbPersons.get(0).getCaretakerId());
        assertNotNull(dbPersons.get(0).getAiPersonId());
    }

    @Test
    void testCreatePersonAdmin() throws Exception {
        CreatePersonRequest request = new CreatePersonRequest(
                "Old Man", 85, "MALE", "202", "B", "Guardian", "+1234567890"
        );

        mockMvc.perform(post("/api/persons")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name", is("Old Man")));

        List<Person> dbPersons = personRepository.findAll();
        assertEquals(1, dbPersons.size());
        assertEquals(admin.getId(), dbPersons.get(0).getCaretakerId());
    }

    @Test
    void testUnauthenticatedCreateRejected() throws Exception {
        CreatePersonRequest request = new CreatePersonRequest(
                "Rahul Sharma", 72, "MALE", "101", "A", "Amit Sharma", "+919876543210"
        );

        mockMvc.perform(post("/api/persons")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testInvalidFieldsRejected() throws Exception {
        // Blank name, negative age, invalid phone format
        CreatePersonRequest request = new CreatePersonRequest(
                "", -5, "MALE", "101", "A", "Amit Sharma", "invalid-phone"
        );

        mockMvc.perform(post("/api/persons")
                        .header("Authorization", "Bearer " + caretaker1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", anyOf(
                        containsString("Name cannot be blank"),
                        containsString("Age must be at least 0"),
                        containsString("Invalid phone format")
                )));
    }

    @Test
    void testInvalidGenderRejected() throws Exception {
        CreatePersonRequest request = new CreatePersonRequest(
                "Rahul", 72, "INVALID_GENDER", "101", "A", "Amit", "+919876543210"
        );

        mockMvc.perform(post("/api/persons")
                        .header("Authorization", "Bearer " + caretaker1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Invalid gender")));
    }

    @Test
    void testGetOwnPersons() throws Exception {
        Person p1 = new Person(null, "Person A", 70, "MALE", "101", "A", "G1", "123456", caretaker1.getId(), "PENDING", "ai-1", 0, Instant.now(), Instant.now());
        Person p2 = new Person(null, "Person B", 75, "FEMALE", "102", "B", "G2", "123456", caretaker2.getId(), "PENDING", "ai-2", 0, Instant.now(), Instant.now());
        personRepository.save(p1);
        personRepository.save(p2);

        // Caretaker 1 requests persons -> gets only Person A
        mockMvc.perform(get("/api/persons")
                        .header("Authorization", "Bearer " + caretaker1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].name", is("Person A")));
    }

    @Test
    void testGetPersonByIdAccessControl() throws Exception {
        Person p1 = new Person(null, "Person A", 70, "MALE", "101", "A", "G1", "123456", caretaker1.getId(), "PENDING", "ai-1", 0, Instant.now(), Instant.now());
        p1 = personRepository.save(p1);

        // Caretaker 1 accessing own -> allowed
        mockMvc.perform(get("/api/persons/" + p1.getId())
                        .header("Authorization", "Bearer " + caretaker1Token))
                .andExpect(status().isOk());

        // Caretaker 2 accessing Caretaker 1's person -> forbidden (403)
        mockMvc.perform(get("/api/persons/" + p1.getId())
                        .header("Authorization", "Bearer " + caretaker2Token))
                .andExpect(status().isForbidden());

        // Admin accessing Caretaker 1's person -> allowed
        mockMvc.perform(get("/api/persons/" + p1.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    void testPersonNotFound() throws Exception {
        mockMvc.perform(get("/api/persons/invalid-id")
                        .header("Authorization", "Bearer " + caretaker1Token))
                .andExpect(status().isNotFound());
    }

    @Test
    void testUpdatePersonAccess() throws Exception {
        Person p1 = new Person(null, "Person A", 70, "MALE", "101", "A", "G1", "+1234567890", caretaker1.getId(), "PENDING", "ai-1", 0, Instant.now(), Instant.now());
        p1 = personRepository.save(p1);

        UpdatePersonRequest update = new UpdatePersonRequest("Person A Updated", 71, "FEMALE", "102", "B", "G1 Updated", "+1234567890");

        // Allowed
        mockMvc.perform(put("/api/persons/" + p1.getId())
                        .header("Authorization", "Bearer " + caretaker1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name", is("Person A Updated")))
                .andExpect(jsonPath("$.data.gender", is("FEMALE")));

        // Caretaker 2 tries to update -> forbidden (403)
        mockMvc.perform(put("/api/persons/" + p1.getId())
                        .header("Authorization", "Bearer " + caretaker2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isForbidden());
    }

    @Test
    void testDeletePersonAccess() throws Exception {
        Person p1 = new Person(null, "Person A", 70, "MALE", "101", "A", "G1", "+1234567890", caretaker1.getId(), "PENDING", "ai-1", 0, Instant.now(), Instant.now());
        p1 = personRepository.save(p1);

        // Caretaker 2 delete -> forbidden
        mockMvc.perform(delete("/api/persons/" + p1.getId())
                        .header("Authorization", "Bearer " + caretaker2Token))
                .andExpect(status().isForbidden());

        // Caretaker 1 delete -> allowed
        mockMvc.perform(delete("/api/persons/" + p1.getId())
                        .header("Authorization", "Bearer " + caretaker1Token))
                .andExpect(status().isOk());

        assertFalse(personRepository.existsById(p1.getId()));
    }

    @Test
    void testFaceRegistrationSuccess() throws Exception {
        Person p1 = new Person(null, "Person A", 70, "MALE", "101", "A", "G1", "+1234567890", caretaker1.getId(), "PENDING", "ai-1", 0, Instant.now(), Instant.now());
        p1 = personRepository.save(p1);

        // Configure mock AI Service client to succeed for all calls
        Mockito.when(aiServiceClient.registerFace(eq(p1.getAiPersonId()), any())).thenReturn(true);

        // Prepare exactly 5 valid multipart images
        MockMultipartFile[] mockFiles = new MockMultipartFile[5];
        for (int i = 0; i < 5; i++) {
            mockFiles[i] = new MockMultipartFile(
                    "files", "face" + i + ".jpg", "image/jpeg", ("bytes" + i).getBytes()
            );
        }

        // POST request
        mockMvc.perform(MockMvcRequestBuilders.multipart("/api/persons/" + p1.getId() + "/faces")
                        .file(mockFiles[0])
                        .file(mockFiles[1])
                        .file(mockFiles[2])
                        .file(mockFiles[3])
                        .file(mockFiles[4])
                        .header("Authorization", "Bearer " + caretaker1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.faceRegistrationStatus", is("REGISTERED")))
                .andExpect(jsonPath("$.data.faceImageCount", is(5)));

        Person updated = personRepository.findById(p1.getId()).orElseThrow();
        assertEquals("REGISTERED", updated.getFaceRegistrationStatus());
        assertEquals(5, updated.getFaceImageCount());
        
        // Assert same AI person ID was sent 5 times
        Mockito.verify(aiServiceClient, Mockito.times(5)).registerFace(eq(p1.getAiPersonId()), any());
    }

    @Test
    void testFaceRegistrationFewerThan5ImagesRejected() throws Exception {
        Person p1 = new Person(null, "Person A", 70, "MALE", "101", "A", "G1", "+1234567890", caretaker1.getId(), "PENDING", "ai-1", 0, Instant.now(), Instant.now());
        p1 = personRepository.save(p1);

        // Provide only 4 files
        MockMultipartFile f1 = new MockMultipartFile("files", "f1.jpg", "image/jpeg", "bytes".getBytes());
        MockMultipartFile f2 = new MockMultipartFile("files", "f2.jpg", "image/jpeg", "bytes".getBytes());
        MockMultipartFile f3 = new MockMultipartFile("files", "f3.jpg", "image/jpeg", "bytes".getBytes());
        MockMultipartFile f4 = new MockMultipartFile("files", "f4.jpg", "image/jpeg", "bytes".getBytes());

        mockMvc.perform(MockMvcRequestBuilders.multipart("/api/persons/" + p1.getId() + "/faces")
                        .file(f1).file(f2).file(f3).file(f4)
                        .header("Authorization", "Bearer " + caretaker1Token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Exactly 5 images")));
    }

    @Test
    void testFaceRegistrationMoreThan5ImagesRejected() throws Exception {
        Person p1 = new Person(null, "Person A", 70, "MALE", "101", "A", "G1", "+1234567890", caretaker1.getId(), "PENDING", "ai-1", 0, Instant.now(), Instant.now());
        p1 = personRepository.save(p1);

        // Provide 6 files
        MockMultipartFile[] mockFiles = new MockMultipartFile[6];
        for (int i = 0; i < 6; i++) {
            mockFiles[i] = new MockMultipartFile(
                    "files", "face" + i + ".jpg", "image/jpeg", ("bytes" + i).getBytes()
            );
        }

        mockMvc.perform(MockMvcRequestBuilders.multipart("/api/persons/" + p1.getId() + "/faces")
                        .file(mockFiles[0]).file(mockFiles[1]).file(mockFiles[2])
                        .file(mockFiles[3]).file(mockFiles[4]).file(mockFiles[5])
                        .header("Authorization", "Bearer " + caretaker1Token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Exactly 5 images")));
    }

    @Test
    void testFaceRegistrationInvalidFileType() throws Exception {
        Person p1 = new Person(null, "Person A", 70, "MALE", "101", "A", "G1", "+1234567890", caretaker1.getId(), "PENDING", "ai-1", 0, Instant.now(), Instant.now());
        p1 = personRepository.save(p1);

        // 4 images are valid, 1 is a text file
        MockMultipartFile f1 = new MockMultipartFile("files", "f1.jpg", "image/jpeg", "bytes".getBytes());
        MockMultipartFile f2 = new MockMultipartFile("files", "f2.jpg", "image/jpeg", "bytes".getBytes());
        MockMultipartFile f3 = new MockMultipartFile("files", "f3.jpg", "image/jpeg", "bytes".getBytes());
        MockMultipartFile f4 = new MockMultipartFile("files", "f4.jpg", "image/jpeg", "bytes".getBytes());
        MockMultipartFile f5 = new MockMultipartFile("files", "f5.txt", "text/plain", "bytes".getBytes()); // TXT

        mockMvc.perform(MockMvcRequestBuilders.multipart("/api/persons/" + p1.getId() + "/faces")
                        .file(f1).file(f2).file(f3).file(f4).file(f5)
                        .header("Authorization", "Bearer " + caretaker1Token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Unsupported file type")));
    }

    @Test
    void testFaceRegistrationAiFailureHandling() throws Exception {
        Person p1 = new Person(null, "Person A", 70, "MALE", "101", "A", "G1", "+1234567890", caretaker1.getId(), "PENDING", "ai-1", 0, Instant.now(), Instant.now());
        p1 = personRepository.save(p1);

        // Mock AI Service connection loss / timeout
        Mockito.when(aiServiceClient.registerFace(eq(p1.getAiPersonId()), any()))
                .thenThrow(new AiServiceException("Timeout occurred contacting AI endpoint"));

        MockMultipartFile[] mockFiles = new MockMultipartFile[5];
        for (int i = 0; i < 5; i++) {
            mockFiles[i] = new MockMultipartFile(
                    "files", "face" + i + ".jpg", "image/jpeg", ("bytes" + i).getBytes()
            );
        }

        mockMvc.perform(MockMvcRequestBuilders.multipart("/api/persons/" + p1.getId() + "/faces")
                        .file(mockFiles[0]).file(mockFiles[1]).file(mockFiles[2])
                        .file(mockFiles[3]).file(mockFiles[4])
                        .header("Authorization", "Bearer " + caretaker1Token))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.success", is(false)))
                .andExpect(jsonPath("$.message", containsString("AI face registration service failed")));

        Person updated = personRepository.findById(p1.getId()).orElseThrow();
        assertEquals("FAILED", updated.getFaceRegistrationStatus());
    }

    @Test
    void testRetryRegistration() throws Exception {
        // Initially failed state
        Person p1 = new Person(null, "Person A", 70, "MALE", "101", "A", "G1", "+1234567890", caretaker1.getId(), "FAILED", "ai-1", 0, Instant.now(), Instant.now());
        p1 = personRepository.save(p1);

        // Success on retry call
        Mockito.when(aiServiceClient.registerFace(eq(p1.getAiPersonId()), any())).thenReturn(true);

        MockMultipartFile[] mockFiles = new MockMultipartFile[5];
        for (int i = 0; i < 5; i++) {
            mockFiles[i] = new MockMultipartFile(
                    "files", "face" + i + ".jpg", "image/jpeg", ("bytes" + i).getBytes()
            );
        }

        mockMvc.perform(MockMvcRequestBuilders.multipart("/api/persons/" + p1.getId() + "/faces")
                        .file(mockFiles[0]).file(mockFiles[1]).file(mockFiles[2])
                        .file(mockFiles[3]).file(mockFiles[4])
                        .header("Authorization", "Bearer " + caretaker1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.faceRegistrationStatus", is("REGISTERED")))
                .andExpect(jsonPath("$.data.faceImageCount", is(5)));

        Person updated = personRepository.findById(p1.getId()).orElseThrow();
        assertEquals("REGISTERED", updated.getFaceRegistrationStatus());
    }
}

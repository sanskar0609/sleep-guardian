package com.sleepguardian.service;

import com.sleepguardian.dto.*;
import com.sleepguardian.entity.*;
import com.sleepguardian.exception.*;
import com.sleepguardian.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class PersonService {

    private static final Logger logger = LoggerFactory.getLogger(PersonService.class);

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private FaceRegistrationService faceRegistrationService;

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

    private void verifyOwnership(Person person) {
        if (!isCurrentUserAdmin()) {
            String currentCaretakerId = getAuthenticatedCaretakerId();
            if (!person.getCaretakerId().equals(currentCaretakerId)) {
                throw new AccessDeniedException("Access denied: You do not own this person record.");
            }
        }
    }

    public ApiResponse<PersonResponse> createPerson(CreatePersonRequest request) {
        // Validate gender
        try {
            Gender.valueOf(request.getGender().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid gender. Gender must be MALE, FEMALE, or OTHER");
        }

        String caretakerId = getAuthenticatedCaretakerId();

        Person person = new Person();
        person.setName(request.getName());
        person.setAge(request.getAge());
        person.setGender(request.getGender().toUpperCase());
        person.setRoom(request.getRoom());
        person.setBed(request.getBed());
        person.setGuardianName(request.getGuardianName());
        person.setGuardianContact(request.getGuardianContact());
        person.setCaretakerId(caretakerId);
        person.setFaceRegistrationStatus(FaceRegistrationStatus.PENDING.name());
        String targetId = (request.getId() != null && !request.getId().trim().isEmpty())
                ? request.getId().trim()
                : new org.bson.types.ObjectId().toHexString();
        person.setId(targetId);
        person.setAiPersonId(targetId);
        person.setFaceImageCount(0);
        person.setCreatedAt(Instant.now());
        person.setUpdatedAt(Instant.now());

        Person saved = personRepository.save(person);
        logger.info("Person created successfully: ID = {}, name = {}", saved.getId(), saved.getName());

        return new ApiResponse<>(true, "Person created successfully", mapToResponse(saved));
    }

    public ApiResponse<List<PersonResponse>> getAllPersons() {
        List<Person> persons;
        if (isCurrentUserAdmin()) {
            persons = personRepository.findAll();
        } else {
            String caretakerId = getAuthenticatedCaretakerId();
            persons = personRepository.findByCaretakerId(caretakerId);
        }

        List<PersonResponse> responses = persons.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        return new ApiResponse<>(true, "Persons retrieved successfully", responses);
    }

    public ApiResponse<PersonResponse> getPersonById(String id) {
        Person person = personRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Person not found with ID: " + id));

        verifyOwnership(person);

        return new ApiResponse<>(true, "Person retrieved successfully", mapToResponse(person));
    }

    public ApiResponse<PersonResponse> updatePerson(String id, UpdatePersonRequest request) {
        Person person = personRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Person not found with ID: " + id));

        verifyOwnership(person);

        // Validate gender
        try {
            Gender.valueOf(request.getGender().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid gender. Gender must be MALE, FEMALE, or OTHER");
        }

        person.setName(request.getName());
        person.setAge(request.getAge());
        person.setGender(request.getGender().toUpperCase());
        person.setRoom(request.getRoom());
        person.setBed(request.getBed());
        person.setGuardianName(request.getGuardianName());
        person.setGuardianContact(request.getGuardianContact());
        person.setUpdatedAt(Instant.now());

        Person updated = personRepository.save(person);
        logger.info("Person updated successfully: ID = {}, name = {}", updated.getId(), updated.getName());

        return new ApiResponse<>(true, "Person updated successfully", mapToResponse(updated));
    }

    public ApiResponse<Void> deletePerson(String id) {
        Person person = personRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Person not found with ID: " + id));

        verifyOwnership(person);

        // Trigger AI face deletion service abstraction
        faceRegistrationService.deleteFaceRegistration(person.getAiPersonId());

        personRepository.delete(person);
        logger.info("Person deleted successfully: ID = {}", id);

        return new ApiResponse<>(true, "Person deleted successfully", null);
    }

    public ApiResponse<FaceRegistrationResponse> registerFaces(String id, MultipartFile[] files) {
        Person person = personRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Person not found with ID: " + id));

        verifyOwnership(person);

        faceRegistrationService.registerFaces(person, files);
        
        FaceRegistrationResponse response = new FaceRegistrationResponse(
                true,
                "Faces registered successfully",
                person.getFaceRegistrationStatus(),
                person.getFaceImageCount()
        );

        return new ApiResponse<>(true, "Face registration completed", response);
    }

    private PersonResponse mapToResponse(Person person) {
        return new PersonResponse(
                person.getId(),
                person.getName(),
                person.getAge(),
                person.getGender(),
                person.getRoom(),
                person.getBed(),
                person.getGuardianName(),
                person.getGuardianContact(),
                person.getFaceRegistrationStatus(),
                person.getFaceImageCount()
        );
    }
}

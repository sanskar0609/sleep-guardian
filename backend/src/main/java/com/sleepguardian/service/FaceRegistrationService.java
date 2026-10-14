package com.sleepguardian.service;

import com.sleepguardian.ai.client.AiServiceClient;
import com.sleepguardian.ai.client.AiServiceException;
import com.sleepguardian.entity.FaceRegistrationStatus;
import com.sleepguardian.entity.Person;
import com.sleepguardian.repository.PersonRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.time.Instant;
import java.util.Objects;

@Service
public class FaceRegistrationService {

    private static final Logger logger = LoggerFactory.getLogger(FaceRegistrationService.class);

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private AiServiceClient aiServiceClient;

    public void registerFaces(Person person, MultipartFile[] files) {
        // 1. Validation checks
        validateFiles(files);

        // Ensure canonical ID is consistent between person.id and person.aiPersonId
        String canonicalPersonId = (person.getId() != null && !person.getId().isBlank()) ? person.getId() : person.getAiPersonId();
        if (canonicalPersonId == null || canonicalPersonId.isBlank()) {
            canonicalPersonId = java.util.UUID.randomUUID().toString();
        }
        person.setAiPersonId(canonicalPersonId);

        logger.info("Face registration started for person ID: {}, AI ID: {}", person.getId(), canonicalPersonId);
        
        // Transition status to REGISTERING
        person.setFaceRegistrationStatus(FaceRegistrationStatus.REGISTERING.name());
        person.setUpdatedAt(Instant.now());
        personRepository.save(person);

        boolean allSucceeded = true;
        int processedCount = 0;

        for (int i = 0; i < files.length; i++) {
            MultipartFile file = files[i];
            logger.info("Registering image {}/5 for person ID: {}", (i + 1), canonicalPersonId);
            try {
                boolean success = aiServiceClient.registerFace(canonicalPersonId, file);
                if (success) {
                    processedCount++;
                } else {
                    logger.error("AI service returned success = false for image {}/5 for person ID: {}", (i + 1), canonicalPersonId);
                    allSucceeded = false;
                    break;
                }
            } catch (Exception e) {
                logger.error("Failed to call AI service for image {}/5: {}", (i + 1), e.getMessage());
                allSucceeded = false;
                break;
            }
        }

        if (allSucceeded && processedCount == 5) {
            person.setFaceRegistrationStatus(FaceRegistrationStatus.REGISTERED.name());
            person.setFaceImageCount(5);
            person.setUpdatedAt(Instant.now());
            personRepository.save(person);
            logger.info("Face registration succeeded for person ID: {}. Registered 5/5 images.", person.getId());
        } else {
            person.setFaceRegistrationStatus(FaceRegistrationStatus.FAILED.name());
            person.setUpdatedAt(Instant.now());
            personRepository.save(person);
            logger.error("Face registration failed for person ID: {}. Processing aborted.", person.getId());
            // Throw exception to indicate failure to caller
            throw new AiServiceException("AI face registration service failed during upload execution.");
        }
    }

    public void deleteFaceRegistration(String aiPersonId) {
        logger.info("Abstract request to delete AI face registrations for AI ID: {}. (Future implementation hook).", aiPersonId);
    }

    private void validateFiles(MultipartFile[] files) {
        if (files == null || files.length != 5) {
            throw new IllegalArgumentException("Exactly 5 images must be provided.");
        }

        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) {
                throw new IllegalArgumentException("File must not be empty.");
            }

            // Verify MIME Type
            String contentType = file.getContentType();
            if (contentType == null || 
                (!contentType.equalsIgnoreCase("image/jpeg") && 
                 !contentType.equalsIgnoreCase("image/jpg") && 
                 !contentType.equalsIgnoreCase("image/png"))) {
                throw new IllegalArgumentException("Unsupported file type. Only JPEG, JPG, and PNG are allowed.");
            }

            // Verify File Extension
            String filename = file.getOriginalFilename();
            if (filename == null || filename.isBlank()) {
                throw new IllegalArgumentException("Invalid filename.");
            }
            String extension = getFileExtension(filename);
            if (!extension.equalsIgnoreCase("jpeg") && 
                !extension.equalsIgnoreCase("jpg") && 
                !extension.equalsIgnoreCase("png")) {
                throw new IllegalArgumentException("Unsupported file extension. Only JPEG, JPG, and PNG are allowed.");
            }

            // Reasonable Size Limit: 5MB
            if (file.getSize() > 5 * 1024 * 1024) {
                throw new IllegalArgumentException("File size must not exceed 5MB.");
            }
        }
    }

    private String getFileExtension(String filename) {
        int lastIndex = filename.lastIndexOf('.');
        if (lastIndex == -1) {
            return "";
        }
        return filename.substring(lastIndex + 1);
    }
}

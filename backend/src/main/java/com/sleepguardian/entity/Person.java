package com.sleepguardian.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;
import java.time.Instant;

@Document(collection = "persons")
public class Person {
    @Id
    private String id;
    
    private String name;
    private Integer age;
    private String gender; // Gender enum stored as string
    
    @Indexed
    private String room;
    
    @Indexed
    private String bed;
    
    private String guardianName;
    private String guardianContact;
    
    @Indexed
    private String caretakerId;
    
    private String faceRegistrationStatus; // FaceRegistrationStatus enum stored as string
    private String aiPersonId;
    private int faceImageCount;
    
    private Instant createdAt;
    private Instant updatedAt;

    public Person() {}

    public Person(String id, String name, Integer age, String gender, String room, String bed, 
                  String guardianName, String guardianContact, String caretakerId, 
                  String faceRegistrationStatus, String aiPersonId, int faceImageCount, 
                  Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.name = name;
        this.age = age;
        this.gender = gender;
        this.room = room;
        this.bed = bed;
        this.guardianName = guardianName;
        this.guardianContact = guardianContact;
        this.caretakerId = caretakerId;
        this.faceRegistrationStatus = faceRegistrationStatus;
        this.aiPersonId = aiPersonId;
        this.faceImageCount = faceImageCount;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    // Getters and Setters
    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Integer getAge() {
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getRoom() {
        return room;
    }

    public void setRoom(String room) {
        this.room = room;
    }

    public String getBed() {
        return bed;
    }

    public void setBed(String bed) {
        this.bed = bed;
    }

    public String getGuardianName() {
        return guardianName;
    }

    public void setGuardianName(String guardianName) {
        this.guardianName = guardianName;
    }

    public String getGuardianContact() {
        return guardianContact;
    }

    public void setGuardianContact(String guardianContact) {
        this.guardianContact = guardianContact;
    }

    public String getCaretakerId() {
        return caretakerId;
    }

    public void setCaretakerId(String caretakerId) {
        this.caretakerId = caretakerId;
    }

    public String getFaceRegistrationStatus() {
        return faceRegistrationStatus;
    }

    public void setFaceRegistrationStatus(String faceRegistrationStatus) {
        this.faceRegistrationStatus = faceRegistrationStatus;
    }

    public String getAiPersonId() {
        return aiPersonId;
    }

    public void setAiPersonId(String aiPersonId) {
        this.aiPersonId = aiPersonId;
    }

    public int getFaceImageCount() {
        return faceImageCount;
    }

    public void setFaceImageCount(int faceImageCount) {
        this.faceImageCount = faceImageCount;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}

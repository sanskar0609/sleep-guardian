package com.sleepguardian.dto;

public class PersonResponse {
    private String id;
    private String name;
    private Integer age;
    private String gender;
    private String room;
    private String bed;
    private String guardianName;
    private String guardianContact;
    private String faceRegistrationStatus;
    private int faceImageCount;

    public PersonResponse() {}

    public PersonResponse(String id, String name, Integer age, String gender, String room, String bed, 
                          String guardianName, String guardianContact, String faceRegistrationStatus, int faceImageCount) {
        this.id = id;
        this.name = name;
        this.age = age;
        this.gender = gender;
        this.room = room;
        this.bed = bed;
        this.guardianName = guardianName;
        this.guardianContact = guardianContact;
        this.faceRegistrationStatus = faceRegistrationStatus;
        this.faceImageCount = faceImageCount;
    }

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

    public String getFaceRegistrationStatus() {
        return faceRegistrationStatus;
    }

    public void setFaceRegistrationStatus(String faceRegistrationStatus) {
        this.faceRegistrationStatus = faceRegistrationStatus;
    }

    public int getFaceImageCount() {
        return faceImageCount;
    }

    public void setFaceImageCount(int faceImageCount) {
        this.faceImageCount = faceImageCount;
    }
}

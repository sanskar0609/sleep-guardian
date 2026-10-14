package com.sleepguardian.dto;

import jakarta.validation.constraints.*;

public class CreatePersonRequest {

    private String id;

    @NotBlank(message = "Name cannot be blank")
    @Size(max = 100, message = "Name must not exceed 100 characters")
    private String name;

    @NotNull(message = "Age is required")
    @Min(value = 0, message = "Age must be at least 0")
    @Max(value = 130, message = "Age must be at most 130")
    private Integer age;

    @NotBlank(message = "Gender is required")
    private String gender; // validated against Gender enum in service

    @NotBlank(message = "Room is required")
    private String room;

    @NotBlank(message = "Bed is required")
    private String bed;

    @NotBlank(message = "Guardian name is required")
    private String guardianName;

    @NotBlank(message = "Guardian contact is required")
    @Pattern(regexp = "^\\+?[0-9\\-\\s()]{7,20}$", message = "Invalid phone format")
    private String guardianContact;

    public CreatePersonRequest() {}

    public CreatePersonRequest(String name, Integer age, String gender, String room, String bed, String guardianName, String guardianContact) {
        this.name = name;
        this.age = age;
        this.gender = gender;
        this.room = room;
        this.bed = bed;
        this.guardianName = guardianName;
        this.guardianContact = guardianContact;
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
}

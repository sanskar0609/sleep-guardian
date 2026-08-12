package com.sleepguardian.controller;

import com.sleepguardian.dto.*;
import com.sleepguardian.service.PersonService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController
@RequestMapping("/api/persons")
@PreAuthorize("hasAnyRole('ADMIN', 'CARETAKER')")
public class PersonController {

    @Autowired
    private PersonService personService;

    @PostMapping
    public ResponseEntity<ApiResponse<PersonResponse>> createPerson(@Valid @RequestBody CreatePersonRequest request) {
        ApiResponse<PersonResponse> response = personService.createPerson(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PersonResponse>>> getAllPersons() {
        ApiResponse<List<PersonResponse>> response = personService.getAllPersons();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PersonResponse>> getPersonById(@PathVariable String id) {
        ApiResponse<PersonResponse> response = personService.getPersonById(id);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<PersonResponse>> updatePerson(
            @PathVariable String id,
            @Valid @RequestBody UpdatePersonRequest request
    ) {
        ApiResponse<PersonResponse> response = personService.updatePerson(id, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deletePerson(@PathVariable String id) {
        ApiResponse<Void> response = personService.deletePerson(id);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/faces")
    public ResponseEntity<ApiResponse<FaceRegistrationResponse>> registerFaces(
            @PathVariable String id,
            @RequestParam("files") MultipartFile[] files
    ) {
        ApiResponse<FaceRegistrationResponse> response = personService.registerFaces(id, files);
        return ResponseEntity.ok(response);
    }
}

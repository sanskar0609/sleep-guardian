package com.sleepguardian.event.controller;

import com.sleepguardian.event.dto.AiEventRequest;
import com.sleepguardian.event.dto.AiEventResponse;
import com.sleepguardian.event.service.AiEventService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sleepguardian.repository.PersonRepository;

@RestController
@RequestMapping("/api/ai/events")
public class AiEventController {

    @Autowired
    private AiEventService aiEventService;

    @Autowired
    private PersonRepository personRepository;

    @Value("${ai.service.secret:development-secret-key-change-me}")
    private String aiServiceSecret;

    @PostMapping
    public ResponseEntity<AiEventResponse> receiveEvent(
            @RequestHeader(value = "X-AI-Service-Key", required = false) String serviceKey,
            @Valid @RequestBody AiEventRequest request) {
        if (serviceKey == null || !serviceKey.equals(aiServiceSecret)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        AiEventResponse response = aiEventService.processAiEvent(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/person-name/{aiPersonId}")
    public ResponseEntity<String> getPersonName(
            @RequestHeader(value = "X-AI-Service-Key", required = false) String serviceKey,
            @PathVariable String aiPersonId) {
        if (serviceKey == null || !serviceKey.equals(aiServiceSecret)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return personRepository.findByAiPersonId(aiPersonId)
                .map(person -> ResponseEntity.ok(person.getName()))
                .orElse(ResponseEntity.notFound().build());
    }
}

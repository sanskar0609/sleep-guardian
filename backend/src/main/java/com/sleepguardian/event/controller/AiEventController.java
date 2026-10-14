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
                .or(() -> personRepository.findById(aiPersonId))
                .map(person -> ResponseEntity.ok(person.getName()))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/person-info/{id}")
    public ResponseEntity<java.util.Map<String, String>> getPersonInfo(
            @RequestHeader(value = "X-AI-Service-Key", required = false) String serviceKey,
            @PathVariable String id) {
        if (serviceKey == null || !serviceKey.equals(aiServiceSecret)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return personRepository.findById(id)
                .or(() -> personRepository.findByAiPersonId(id))
                .map(person -> {
                    java.util.Map<String, String> map = new java.util.HashMap<>();
                    map.put("id", person.getId() != null ? person.getId() : "");
                    map.put("canonical_id", person.getId() != null ? person.getId() : "");
                    map.put("aiPersonId", person.getAiPersonId() != null ? person.getAiPersonId() : "");
                    map.put("name", person.getName() != null ? person.getName() : "Unknown");
                    map.put("room", person.getRoom() != null ? person.getRoom() : "");
                    map.put("bed", person.getBed() != null ? person.getBed() : "");
                    return ResponseEntity.ok(map);
                })
                .orElse(ResponseEntity.notFound().build());
    }
}

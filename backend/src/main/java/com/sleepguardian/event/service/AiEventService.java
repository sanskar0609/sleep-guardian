package com.sleepguardian.event.service;

import com.sleepguardian.event.dto.AiEventRequest;
import com.sleepguardian.event.dto.AiEventResponse;
import com.sleepguardian.event.entity.AiEvent;
import com.sleepguardian.event.repository.AiEventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import java.time.Instant;

@Service
public class AiEventService {

    private static final Logger logger = LoggerFactory.getLogger(AiEventService.class);

    @Autowired
    private AiEventRepository aiEventRepository;

    @Autowired
    private EventProcessingService eventProcessingService;

    public AiEventResponse processAiEvent(AiEventRequest request) {
        if (aiEventRepository.existsByEventId(request.getEventId())) {
            logger.info("Duplicate event detected (app level): {}", request.getEventId());
            return new AiEventResponse(true, "Event already processed", true);
        }

        AiEvent event = new AiEvent();
        event.setEventId(request.getEventId());
        event.setEventType(request.getEventType());
        event.setTimestamp(request.getTimestamp());
        event.setCameraId(request.getCameraId());
        event.setPersonId(request.getPersonId());
        event.setTrackId(request.getTrackId());
        event.setMetadata(request.getMetadata());
        event.setProcessed(true);
        event.setCreatedAt(Instant.now());

        try {
            aiEventRepository.save(event);
        } catch (DuplicateKeyException e) {
            logger.info("Duplicate event detected (database unique index level): {}", request.getEventId());
            return new AiEventResponse(true, "Event already processed", true);
        }

        eventProcessingService.processEvent(event);

        return new AiEventResponse(true, "Event processed successfully", false);
    }
}

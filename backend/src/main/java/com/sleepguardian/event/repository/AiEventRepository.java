package com.sleepguardian.event.repository;

import com.sleepguardian.event.entity.AiEvent;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface AiEventRepository extends MongoRepository<AiEvent, String> {
    Optional<AiEvent> findByEventId(String eventId);
    boolean existsByEventId(String eventId);
}

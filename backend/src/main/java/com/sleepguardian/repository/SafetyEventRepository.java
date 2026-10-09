package com.sleepguardian.repository;

import com.sleepguardian.entity.SafetyEvent;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SafetyEventRepository extends MongoRepository<SafetyEvent, String> {

    // Used for checking cooldowns
    Optional<SafetyEvent> findTopByCameraIdAndEventTypeOrderByTimestampDesc(Long cameraId, String eventType);
}

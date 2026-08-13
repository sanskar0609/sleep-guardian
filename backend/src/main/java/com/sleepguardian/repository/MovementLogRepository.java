package com.sleepguardian.repository;

import com.sleepguardian.entity.MovementLog;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface MovementLogRepository extends MongoRepository<MovementLog, String> {
    List<MovementLog> findBySleepSessionIdOrderByTimestampAsc(String sleepSessionId);
    List<MovementLog> findByPersonIdOrderByTimestampDesc(String personId);
    List<MovementLog> findByCameraIdOrderByTimestampDesc(String cameraId);
    long countBySleepSessionId(String sleepSessionId);
    boolean existsByEventId(String eventId);
}

package com.sleepguardian.repository;

import com.sleepguardian.entity.SleepSession;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import java.util.Optional;

public interface SleepSessionRepository extends MongoRepository<SleepSession, String> {
    Optional<SleepSession> findByPersonIdAndStatus(String personId, String status);
    List<SleepSession> findByPersonIdAndStatusOrderBySleepStartDesc(String personId, String status);
    List<SleepSession> findByPersonIdOrderBySleepStartDesc(String personId);
    List<SleepSession> findByCameraIdOrderBySleepStartDesc(String cameraId);
}

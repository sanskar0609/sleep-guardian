package com.sleepguardian.repository;

import com.sleepguardian.entity.DeviceToken;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DeviceTokenRepository extends MongoRepository<DeviceToken, String> {
    Optional<DeviceToken> findByFcmToken(String fcmToken);
    List<DeviceToken> findByUserIdAndActiveTrue(String userId);
    List<DeviceToken> findAllByActiveTrue();
    void deleteByFcmToken(String fcmToken);
}


package com.sleepguardian.repository;

import com.sleepguardian.entity.Alert;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface AlertRepository extends MongoRepository<Alert, String> {
}

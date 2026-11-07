package com.sleepguardian.repository;

import com.sleepguardian.entity.Alert;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface AlertRepository extends MongoRepository<Alert, String> {
    List<Alert> findByStatusIgnoreCase(String status, Sort sort);
}

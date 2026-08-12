package com.sleepguardian.repository;

import com.sleepguardian.entity.Camera;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface CameraRepository extends MongoRepository<Camera, String> {
}

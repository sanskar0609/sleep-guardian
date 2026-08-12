package com.sleepguardian.repository;

import com.sleepguardian.entity.Person;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface PersonRepository extends MongoRepository<Person, String> {
    List<Person> findByCaretakerId(String caretakerId);
}

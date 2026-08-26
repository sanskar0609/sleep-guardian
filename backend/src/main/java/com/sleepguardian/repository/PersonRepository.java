package com.sleepguardian.repository;

import com.sleepguardian.entity.Person;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import java.util.Optional;

public interface PersonRepository extends MongoRepository<Person, String> {
    List<Person> findByCaretakerId(String caretakerId);

    Optional<Person> findByAiPersonId(String aiPersonId);
}

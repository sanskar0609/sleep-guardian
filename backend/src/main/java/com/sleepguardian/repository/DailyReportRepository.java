package com.sleepguardian.repository;

import com.sleepguardian.entity.DailyReport;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import java.util.List;
import java.util.Optional;

public interface DailyReportRepository extends MongoRepository<DailyReport, String> {
    Optional<DailyReport> findByPersonIdAndDate(String personId, String date);
    List<DailyReport> findByPersonId(String personId);

    @Query("{ 'personId' : ?0, 'date' : { '$gte' : ?1, '$lte' : ?2 } }")
    List<DailyReport> findByPersonIdAndDateBetween(String personId, String startDate, String endDate);

    List<DailyReport> findByDate(String date);

    @Query("{ 'personId' : { '$in' : ?0 }, 'date' : ?1 }")
    List<DailyReport> findByPersonIdInAndDate(List<String> personIds, String date);
}

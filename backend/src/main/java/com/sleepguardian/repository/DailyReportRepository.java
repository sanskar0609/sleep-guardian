package com.sleepguardian.repository;

import com.sleepguardian.entity.DailyReport;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import java.util.Optional;

public interface DailyReportRepository extends MongoRepository<DailyReport, String> {
    Optional<DailyReport> findByPersonIdAndDate(String personId, String date);
    List<DailyReport> findByPersonId(String personId);
    List<DailyReport> findByPersonIdAndDateBetween(String personId, String startDate, String endDate);
}

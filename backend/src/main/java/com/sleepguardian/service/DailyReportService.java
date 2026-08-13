package com.sleepguardian.service;

import com.sleepguardian.dto.DailyReportResponse;
import com.sleepguardian.entity.*;
import com.sleepguardian.exception.*;
import com.sleepguardian.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DailyReportService {

    private static final Logger logger = LoggerFactory.getLogger(DailyReportService.class);

    @Autowired
    private DailyReportRepository dailyReportRepository;

    @Autowired
    private SleepSessionRepository sleepSessionRepository;

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private SleepSessionService sleepSessionService;

    @Autowired
    private MongoTemplate mongoTemplate;

    @Value("${sleepguardian.timezone:Asia/Kolkata}")
    private String timezone;

    public DailyReportResponse generateReport(String personId, String dateStr) {
        logger.info("Daily report generation started for person ID = {} on date = {}", personId, dateStr);

        // 1. Verify person exists
        if (!personRepository.existsById(personId)) {
            throw new ResourceNotFoundException("Person not found with ID: " + personId);
        }

        // 2. Validate date parameter format
        LocalDate targetDate;
        try {
            targetDate = LocalDate.parse(dateStr);
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("Invalid date format. Expected YYYY-MM-DD: " + dateStr);
        }

        ZoneId zoneId = ZoneId.of(timezone);

        // 3. Find sleep sessions for the person
        List<SleepSession> allSessions = sleepSessionRepository.findByPersonIdOrderBySleepStartDesc(personId);
        logger.info("Found {} total sleep sessions for person ID = {}", allSessions.size(), personId);

        // 4. Filter sessions belonging to the person and target date
        List<SleepSession> sessionsOnDate = allSessions.stream()
                .filter(s -> s.getSleepStart() != null)
                .filter(s -> LocalDate.ofInstant(s.getSleepStart(), zoneId).equals(targetDate))
                .collect(Collectors.toList());
        logger.info("Found {} sessions on date {}", sessionsOnDate.size(), dateStr);

        // Filter completed sessions for duration and efficiency
        List<SleepSession> completedSessions = sessionsOnDate.stream()
                .filter(s -> "COMPLETED".equals(s.getStatus()))
                .collect(Collectors.toList());
        logger.info("Found {} completed sessions on date {}", completedSessions.size(), dateStr);

        // 5. Calculate sleep duration in minutes (Time Asleep) and track bounds for Time in Bed
        long timeAsleepMinutes = 0;
        Instant firstStart = null;
        Instant finalWake = null;

        for (SleepSession session : completedSessions) {
            if (session.getSleepStart() != null && session.getWakeTime() != null) {
                long durMin = java.time.Duration.between(session.getSleepStart(), session.getWakeTime()).toMinutes();
                if (durMin < 0) {
                    logger.warn("Negative duration detected for session ID = {}. Setting to 0.", session.getId());
                    durMin = 0;
                }
                timeAsleepMinutes += durMin;

                if (firstStart == null || session.getSleepStart().isBefore(firstStart)) {
                    firstStart = session.getSleepStart();
                }
                if (finalWake == null || session.getWakeTime().isAfter(finalWake)) {
                    finalWake = session.getWakeTime();
                }
            }
        }
        logger.info("Calculated timeAsleepMinutes = {} for date = {}", timeAsleepMinutes, dateStr);

        // 6. Calculate Time in Bed
        long timeInBedMinutes = 0;
        if (firstStart != null && finalWake != null && !finalWake.isBefore(firstStart)) {
            timeInBedMinutes = java.time.Duration.between(firstStart, finalWake).toMinutes();
            if (timeInBedMinutes < 0) {
                timeInBedMinutes = 0;
            }
        }
        logger.info("Calculated timeInBedMinutes = {} for date = {}", timeInBedMinutes, dateStr);

        // 7. Calculate sleep efficiency percentage
        double efficiencyPct = 0.0;
        if (timeInBedMinutes > 0) {
            efficiencyPct = ((double) timeAsleepMinutes / timeInBedMinutes) * 100.0;
            if (efficiencyPct > 100.0) {
                efficiencyPct = 100.0;
            }
            efficiencyPct = Math.round(efficiencyPct * 100.0) / 100.0; // round to 2 decimal places
        }
        logger.info("Calculated efficiencyPct = {}% for date = {}", efficiencyPct, dateStr);

        // 8. Calculate interruptions
        long interruptions = 0;
        for (SleepSession session : sessionsOnDate) {
            if (session.getInterruptionCount() != null) {
                interruptions += session.getInterruptionCount();
            }
        }
        logger.info("Calculated interruptions = {} for date = {}", interruptions, dateStr);

        // 9. Calculate average movement score using MongoDB Aggregation
        double movementAvg = 0.0;
        List<String> sessionIds = sessionsOnDate.stream()
                .map(SleepSession::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

        Instant startOfDay = targetDate.atStartOfDay(zoneId).toInstant();
        Instant endOfDay = targetDate.plusDays(1).atStartOfDay(zoneId).toInstant();

        Criteria criteria = Criteria.where("personId").is(personId);
        Criteria dateCriteria = new Criteria().orOperator(
                Criteria.where("sleepSessionId").in(sessionIds),
                Criteria.where("timestamp").gte(startOfDay).lt(endOfDay)
        );
        criteria.andOperator(dateCriteria);

        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(criteria),
                Aggregation.group().avg("movementScore").as("averageScore")
        );

        AggregationResults<Map> results = mongoTemplate.aggregate(aggregation, "movement_logs", Map.class);
        if (results.getUniqueMappedResult() != null && results.getUniqueMappedResult().containsKey("averageScore")) {
            Object avgObj = results.getUniqueMappedResult().get("averageScore");
            if (avgObj instanceof Number) {
                movementAvg = ((Number) avgObj).doubleValue();
                movementAvg = Math.round(movementAvg * 100.0) / 100.0;
            }
        }
        logger.info("Calculated movementAvg = {} for date = {}", movementAvg, dateStr);

        // 10. Upsert / Save DailyReport
        Optional<DailyReport> existingReportOpt = dailyReportRepository.findByPersonIdAndDate(personId, dateStr);
        DailyReport report;
        if (existingReportOpt.isPresent()) {
            report = existingReportOpt.get();
            report.setDurationMinutes(timeAsleepMinutes);
            report.setInterruptions(interruptions);
            report.setMovementAvg(movementAvg);
            report.setEfficiencyPct(efficiencyPct);
            report.setUpdatedAt(Instant.now());
            logger.info("Updating existing report for person ID = {} on date = {}", personId, dateStr);
        } else {
            report = new DailyReport(
                    null,
                    personId,
                    dateStr,
                    timeAsleepMinutes,
                    interruptions,
                    movementAvg,
                    efficiencyPct,
                    Instant.now(),
                    Instant.now()
            );
            logger.info("Creating new report for person ID = {} on date = {}", personId, dateStr);
        }

        try {
            report = dailyReportRepository.save(report);
            logger.info("Saved report ID = {} to MongoDB", report.getId());
        } catch (org.springframework.dao.DuplicateKeyException ex) {
            logger.warn("Concurrently hit DuplicateKeyException. Re-fetching and updating report.");
            existingReportOpt = dailyReportRepository.findByPersonIdAndDate(personId, dateStr);
            if (existingReportOpt.isPresent()) {
                DailyReport concurrentReport = existingReportOpt.get();
                concurrentReport.setDurationMinutes(timeAsleepMinutes);
                concurrentReport.setInterruptions(interruptions);
                concurrentReport.setMovementAvg(movementAvg);
                concurrentReport.setEfficiencyPct(efficiencyPct);
                concurrentReport.setUpdatedAt(Instant.now());
                report = dailyReportRepository.save(concurrentReport);
            } else {
                throw ex; // Re-throw if it wasn't a duplicate key race on the same personId+date
            }
        }

        return mapToResponse(report);
    }

    public DailyReportResponse getReportForPersonAndDate(String personId, String dateStr) {
        // Verify person exists
        if (!personRepository.existsById(personId)) {
            throw new ResourceNotFoundException("Person not found with ID: " + personId);
        }
        
        // Validate date format
        try {
            LocalDate.parse(dateStr);
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("Invalid date format. Expected YYYY-MM-DD: " + dateStr);
        }

        // Verify caretaker access bounds
        sleepSessionService.verifyPersonAccess(personId);

        DailyReport report = dailyReportRepository.findByPersonIdAndDate(personId, dateStr)
                .orElseThrow(() -> new ResourceNotFoundException("Daily report not found for person ID: " + personId + " and date: " + dateStr));

        return mapToResponse(report);
    }

    public List<DailyReportResponse> getReportsForPerson(String personId) {
        // Verify person exists
        if (!personRepository.existsById(personId)) {
            throw new ResourceNotFoundException("Person not found with ID: " + personId);
        }

        // Verify caretaker access bounds
        sleepSessionService.verifyPersonAccess(personId);

        List<DailyReport> reports = dailyReportRepository.findByPersonId(personId);
        return reports.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public DailyReportResponse mapToResponse(DailyReport report) {
        return new DailyReportResponse(
                report.getId(),
                report.getPersonId(),
                report.getDate(),
                report.getDurationMinutes(),
                report.getInterruptions(),
                report.getMovementAvg(),
                report.getEfficiencyPct(),
                report.getCreatedAt(),
                report.getUpdatedAt()
        );
    }
}

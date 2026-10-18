package com.sleepguardian.service;

import com.sleepguardian.dto.FacilityMonthlyReportResponse;
import com.sleepguardian.dto.MonthlyReportResponse;
import com.sleepguardian.dto.ResidentMonthlySummaryItem;
import com.sleepguardian.entity.*;
import com.sleepguardian.exception.*;
import com.sleepguardian.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Month;
import java.time.ZoneId;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class MonthlyReportService {

    private static final Logger logger = LoggerFactory.getLogger(MonthlyReportService.class);

    @Autowired
    private DailyReportRepository dailyReportRepository;

    @Autowired
    private SleepSessionRepository sleepSessionRepository;

    @Autowired
    private PersonRepository personRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SleepSessionService sleepSessionService;

    @Value("${sleepguardian.timezone:Asia/Kolkata}")
    private String timezone;

    @Value("${sleepguardian.trend.threshold-minutes:15}")
    private int trendThresholdMinutes;

    public MonthlyReportResponse getMonthlySummary(String personId, int year, int month) {
        logger.info("Generating dynamic Monthly Report for personId = {}, year = {}, month = {}", personId, year, month);

        // 1. Validate personId exists
        if (!personRepository.existsById(personId)) {
            throw new ResourceNotFoundException("Person not found with ID: " + personId);
        }

        // 2. Validate year and month
        if (year <= 0) {
            throw new IllegalArgumentException("Invalid year. Year must be a positive integer.");
        }
        if (month < 1 || month > 12) {
            throw new IllegalArgumentException("Invalid month. Month must be between 1 and 12.");
        }

        // 3. Verify security access
        sleepSessionService.verifyPersonAccess(personId);

        // 4. Calculate month boundaries
        String startDateStr = String.format("%04d-%02d-01", year, month);
        int lengthOfMonth = java.time.YearMonth.of(year, month).lengthOfMonth();
        String endDateStr = String.format("%04d-%02d-%02d", year, month, lengthOfMonth);

        // 5. Query daily reports in date range
        List<DailyReport> reports = dailyReportRepository.findByPersonIdAndDateBetween(personId, startDateStr, endDateStr);
        logger.info("Found {} daily reports for personId = {} in range {} to {}", reports.size(), personId, startDateStr, endDateStr);

        // Filter reports with valid sleep duration (> 0)
        List<DailyReport> validReports = reports.stream()
                .filter(r -> r.getDurationMinutes() != null && r.getDurationMinutes() > 0)
                .collect(Collectors.toList());

        int daysWithSleepData = validReports.size();

        Double averageSleepMinutes = 0.0;
        Long maximumSleepMinutes = 0L;
        Long minimumSleepMinutes = 0L;

        if (daysWithSleepData > 0) {
            long totalSleepMinutes = validReports.stream().mapToLong(DailyReport::getDurationMinutes).sum();
            averageSleepMinutes = (double) totalSleepMinutes / daysWithSleepData;
            maximumSleepMinutes = validReports.stream().mapToLong(DailyReport::getDurationMinutes).max().orElse(0L);
            minimumSleepMinutes = validReports.stream().mapToLong(DailyReport::getDurationMinutes).min().orElse(0L);
        }

        // Average interruptions: sum(interruptions) / total reports count
        Double averageInterruptions = 0.0;
        if (!reports.isEmpty()) {
            long totalInterruptions = reports.stream()
                    .mapToLong(r -> r.getInterruptions() != null ? r.getInterruptions() : 0L)
                    .sum();
            averageInterruptions = (double) totalInterruptions / reports.size();
        }

        // Average movement: average(movementAvg)
        Double averageMovement = 0.0;
        List<DailyReport> reportsWithMovement = reports.stream()
                .filter(r -> r.getMovementAvg() != null)
                .collect(Collectors.toList());
        if (!reportsWithMovement.isEmpty()) {
            double totalMovement = reportsWithMovement.stream().mapToDouble(DailyReport::getMovementAvg).sum();
            averageMovement = totalMovement / reportsWithMovement.size();
        }

        // Average sleep efficiency: average(efficiencyPct)
        Double averageEfficiencyPct = 0.0;
        List<DailyReport> reportsWithEfficiency = reports.stream()
                .filter(r -> r.getEfficiencyPct() != null)
                .collect(Collectors.toList());
        if (!reportsWithEfficiency.isEmpty()) {
            double totalEfficiency = reportsWithEfficiency.stream().mapToDouble(DailyReport::getEfficiencyPct).sum();
            averageEfficiencyPct = totalEfficiency / reportsWithEfficiency.size();
        }

        // 6. Trend calculation (First half vs. Second half)
        String trend = calculateTrend(validReports);

        // 7. Clock time averages from completed sleep sessions
        ZoneId zoneId = ZoneId.of(timezone);
        LocalDate startOfMonth = LocalDate.of(year, month, 1);
        LocalDate endOfMonth = startOfMonth.plusMonths(1);
        Instant rangeStart = startOfMonth.atStartOfDay(zoneId).toInstant();
        Instant rangeEnd = endOfMonth.atStartOfDay(zoneId).toInstant();

        List<SleepSession> allSessions = sleepSessionRepository.findByPersonIdOrderBySleepStartDesc(personId);
        List<SleepSession> completedSessionsInMonth = allSessions.stream()
                .filter(s -> "COMPLETED".equals(s.getStatus()))
                .filter(s -> s.getSleepStart() != null && s.getWakeTime() != null)
                .filter(s -> {
                    Instant start = s.getSleepStart();
                    return !start.isBefore(rangeStart) && start.isBefore(rangeEnd);
                })
                .collect(Collectors.toList());

        List<Instant> sleepStartInstants = completedSessionsInMonth.stream()
                .map(SleepSession::getSleepStart)
                .collect(Collectors.toList());

        List<Instant> wakeTimeInstants = completedSessionsInMonth.stream()
                .map(SleepSession::getWakeTime)
                .collect(Collectors.toList());

        String averageSleepTime = calculateAverageClockTime(sleepStartInstants, zoneId);
        String averageWakeTime = calculateAverageClockTime(wakeTimeInstants, zoneId);

        String monthName = Month.of(month).getDisplayName(TextStyle.FULL, Locale.ENGLISH);

        // 8. Round statistics in Response DTO
        return new MonthlyReportResponse(
                personId,
                year,
                month,
                monthName,
                daysWithSleepData,
                roundTo1Decimal(averageSleepMinutes),
                maximumSleepMinutes,
                minimumSleepMinutes,
                averageSleepTime,
                averageWakeTime,
                roundTo1Decimal(averageInterruptions),
                roundTo2Decimals(averageMovement),
                roundTo1Decimal(averageEfficiencyPct),
                trend
        );
    }

    private String calculateTrend(List<DailyReport> validReports) {
        List<DailyReport> firstHalf = validReports.stream()
                .filter(r -> getDayOfMonth(r.getDate()) <= 15)
                .collect(Collectors.toList());

        List<DailyReport> secondHalf = validReports.stream()
                .filter(r -> getDayOfMonth(r.getDate()) >= 16)
                .collect(Collectors.toList());

        if (firstHalf.isEmpty() || secondHalf.isEmpty()) {
            return "STABLE";
        }

        double firstHalfAvg = firstHalf.stream().mapToLong(DailyReport::getDurationMinutes).average().orElse(0.0);
        double secondHalfAvg = secondHalf.stream().mapToLong(DailyReport::getDurationMinutes).average().orElse(0.0);

        double diff = secondHalfAvg - firstHalfAvg;
        if (diff >= trendThresholdMinutes) {
            return "IMPROVING";
        } else if (diff <= -trendThresholdMinutes) {
            return "DECLINING";
        } else {
            return "STABLE";
        }
    }

    private int getDayOfMonth(String dateStr) {
        try {
            return LocalDate.parse(dateStr).getDayOfMonth();
        } catch (Exception e) {
            return 1;
        }
    }

    private String calculateAverageClockTime(List<Instant> instants, ZoneId zoneId) {
        if (instants == null || instants.isEmpty()) {
            return null;
        }

        double sumX = 0;
        double sumY = 0;
        int count = 0;

        for (Instant instant : instants) {
            if (instant == null) continue;
            java.time.ZonedDateTime zdt = instant.atZone(zoneId);
            int hour = zdt.getHour();
            int minute = zdt.getMinute();
            int second = zdt.getSecond();
            
            double totalSeconds = hour * 3600.0 + minute * 60.0 + second;
            double angle = (totalSeconds / 86400.0) * 2 * Math.PI;

            sumX += Math.cos(angle);
            sumY += Math.sin(angle);
            count++;
        }

        if (count == 0) {
            return null;
        }

        double avgX = sumX / count;
        double avgY = sumY / count;

        double avgAngle = Math.atan2(avgY, avgX);
        if (avgAngle < 0) {
            avgAngle += 2 * Math.PI;
        }

        double avgTotalSeconds = (avgAngle / (2 * Math.PI)) * 86400.0;
        long roundedSeconds = Math.round(avgTotalSeconds);
        if (roundedSeconds >= 86400) {
            roundedSeconds = 0;
        }

        long hour = roundedSeconds / 3600;
        long minute = (roundedSeconds % 3600) / 60;

        return String.format("%02d:%02d", hour, minute);
    }

    public List<Person> getAccessiblePersons() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN"))) {
            return personRepository.findAll();
        }
        if (authentication != null && authentication.getPrincipal() instanceof String) {
            String email = (String) authentication.getPrincipal();
            Optional<User> userOpt = userRepository.findByEmail(email);
            if (userOpt.isPresent()) {
                return personRepository.findByCaretakerId(userOpt.get().getId());
            }
        }
        return personRepository.findAll();
    }

    public FacilityMonthlyReportResponse getFacilityMonthlySummary(int year, int month) {
        if (year <= 0) {
            throw new IllegalArgumentException("Invalid year. Year must be a positive integer.");
        }
        if (month < 1 || month > 12) {
            throw new IllegalArgumentException("Invalid month. Month must be between 1 and 12.");
        }

        List<Person> accessiblePersons = getAccessiblePersons();
        List<ResidentMonthlySummaryItem> items = new ArrayList<>();

        double sumSleepMinutes = 0;
        double sumAwakeMinutes = 0;
        double sumEfficiency = 0;
        int activeCount = 0;

        for (Person person : accessiblePersons) {
            try {
                MonthlyReportResponse singleRes = getMonthlySummary(person.getId(), year, month);
                boolean hasData = singleRes.getDaysWithSleepData() > 0;
                Double avgSleep = singleRes.getAverageSleepMinutes();
                Double avgAwake = singleRes.getAverageAwakeMinutes();
                Double avgEff = singleRes.getAverageEfficiencyPct();

                if (hasData) {
                    activeCount++;
                    if (avgSleep != null) sumSleepMinutes += avgSleep;
                    if (avgAwake != null) sumAwakeMinutes += avgAwake;
                    if (avgEff != null) sumEfficiency += avgEff;
                }

                ResidentMonthlySummaryItem item = new ResidentMonthlySummaryItem(
                        person.getId(),
                        person.getName(),
                        person.getRoom(),
                        person.getBed(),
                        singleRes.getDaysWithSleepData(),
                        avgSleep,
                        singleRes.getMaximumSleepMinutes(),
                        singleRes.getMinimumSleepMinutes(),
                        singleRes.getAverageSleepTime(),
                        singleRes.getAverageWakeTime(),
                        singleRes.getAverageInterruptions(),
                        singleRes.getAverageMovement(),
                        avgEff,
                        singleRes.getTrend()
                );
                items.add(item);
            } catch (Exception ex) {
                logger.error("Error generating monthly summary for person {}: {}", person.getId(), ex.getMessage());
            }
        }

        Double facilityAvgSleep = activeCount > 0 ? roundTo1Decimal(sumSleepMinutes / activeCount) : 0.0;
        Double facilityAvgAwake = activeCount > 0 ? roundTo1Decimal(sumAwakeMinutes / activeCount) : 1440.0;
        Double facilityAvgEff = activeCount > 0 ? roundTo1Decimal(sumEfficiency / activeCount) : 0.0;
        String monthName = Month.of(month).getDisplayName(TextStyle.FULL, Locale.ENGLISH);

        return new FacilityMonthlyReportResponse(
                year,
                month,
                monthName,
                accessiblePersons.size(),
                activeCount,
                facilityAvgSleep,
                facilityAvgAwake,
                facilityAvgEff,
                items
        );
    }

    private Double roundTo1Decimal(Double val) {
        if (val == null) return null;
        return Math.round(val * 10.0) / 10.0;
    }

    private Double roundTo2Decimals(Double val) {
        if (val == null) return null;
        return Math.round(val * 100.0) / 100.0;
    }
}

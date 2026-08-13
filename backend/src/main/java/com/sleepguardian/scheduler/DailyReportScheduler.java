package com.sleepguardian.scheduler;

import com.sleepguardian.entity.Person;
import com.sleepguardian.repository.PersonRepository;
import com.sleepguardian.service.DailyReportService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Component
public class DailyReportScheduler {

    private static final Logger logger = LoggerFactory.getLogger(DailyReportScheduler.class);

    @Autowired
    private DailyReportService dailyReportService;

    @Autowired
    private PersonRepository personRepository;

    @Value("${sleepguardian.timezone:Asia/Kolkata}")
    private String timezone;

    // Run every day at 1:00 AM in the configured timezone
    @Scheduled(cron = "0 0 1 * * *", zone = "${sleepguardian.timezone:Asia/Kolkata}")
    public void generateDailyReports() {
        logger.info("Scheduled daily report generation started.");
        try {
            ZoneId zoneId = ZoneId.of(timezone);
            LocalDate yesterday = LocalDate.now(zoneId).minusDays(1);
            String dateStr = yesterday.toString();
            
            logger.info("Generating reports for date: {}", dateStr);
            List<Person> persons = personRepository.findAll();
            for (Person person : persons) {
                try {
                    logger.info("Processing report for person: {}", person.getId());
                    dailyReportService.generateReport(person.getId(), dateStr);
                } catch (Exception e) {
                    logger.error("Failed to generate scheduled report for person ID = {} on date = {}: {}", person.getId(), dateStr, e.getMessage(), e);
                }
            }
            logger.info("Scheduled daily report generation completed successfully for date: {}", dateStr);
        } catch (Exception e) {
            logger.error("Global scheduled daily report generation failed: {}", e.getMessage(), e);
        }
    }
}

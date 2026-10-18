package com.sleepguardian.controller;

import com.sleepguardian.dto.ApiResponse;
import com.sleepguardian.dto.DailyReportResponse;
import com.sleepguardian.dto.FacilityDailyReportResponse;
import com.sleepguardian.service.DailyReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN', 'CARETAKER')")
public class DailyReportController {

    @Autowired
    private DailyReportService dailyReportService;

    @Value("${sleepguardian.timezone:Asia/Kolkata}")
    private String timezone;

    @GetMapping("/reports/daily")
    public ResponseEntity<ApiResponse<FacilityDailyReportResponse>> getFacilityDailyReport(
            @RequestParam(required = false) String date) {
        FacilityDailyReportResponse response = dailyReportService.getFacilityDailyReport(date);
        return ResponseEntity.ok(new ApiResponse<>(true, "Facility daily report retrieved successfully", response));
    }

    @PostMapping("/reports/daily/generate")
    public ResponseEntity<ApiResponse<FacilityDailyReportResponse>> generateFacilityDailyReport(
            @RequestParam(required = false) String date) {
        FacilityDailyReportResponse response = dailyReportService.generateFacilityDailyReport(date);
        return ResponseEntity.ok(new ApiResponse<>(true, "Facility daily reports generated successfully", response));
    }

    @GetMapping("/persons/{personId}/reports")
    public ResponseEntity<ApiResponse<List<DailyReportResponse>>> getReportsForPerson(@PathVariable String personId) {
        List<DailyReportResponse> response = dailyReportService.getReportsForPerson(personId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Daily reports retrieved successfully", response));
    }

    @GetMapping("/persons/{personId}/reports/{date}")
    public ResponseEntity<ApiResponse<DailyReportResponse>> getReportForPersonAndDate(
            @PathVariable String personId,
            @PathVariable String date) {
        DailyReportResponse response = dailyReportService.getReportForPersonAndDate(personId, date);
        return ResponseEntity.ok(new ApiResponse<>(true, "Daily report retrieved successfully", response));
    }

    @PostMapping("/persons/{personId}/reports/{date}/generate")
    public ResponseEntity<ApiResponse<DailyReportResponse>> generateReport(
            @PathVariable String personId,
            @PathVariable String date) {
        DailyReportResponse response = dailyReportService.generateReport(personId, date);
        return ResponseEntity.ok(new ApiResponse<>(true, "Daily report generated successfully", response));
    }

    @PostMapping("/persons/{personId}/reports/generate")
    public ResponseEntity<ApiResponse<DailyReportResponse>> generateReportForYesterday(
            @PathVariable String personId,
            @RequestParam(required = false) String date) {
        String targetDate;
        if (date != null && !date.isBlank()) {
            targetDate = date;
        } else {
            ZoneId zoneId = ZoneId.of(timezone);
            targetDate = LocalDate.now(zoneId).minusDays(1).toString();
        }
        DailyReportResponse response = dailyReportService.generateReport(personId, targetDate);
        return ResponseEntity.ok(new ApiResponse<>(true, "Daily report generated successfully", response));
    }
}

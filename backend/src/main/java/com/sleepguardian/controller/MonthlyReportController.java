package com.sleepguardian.controller;

import com.sleepguardian.dto.ApiResponse;
import com.sleepguardian.dto.FacilityMonthlyReportResponse;
import com.sleepguardian.dto.MonthlyReportResponse;
import com.sleepguardian.service.MonthlyReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN', 'CARETAKER')")
public class MonthlyReportController {

    @Autowired
    private MonthlyReportService monthlyReportService;

    @GetMapping("/reports/monthly")
    public ResponseEntity<ApiResponse<FacilityMonthlyReportResponse>> getFacilityMonthlySummary(
            @RequestParam int year,
            @RequestParam int month) {
        FacilityMonthlyReportResponse response = monthlyReportService.getFacilityMonthlySummary(year, month);
        return ResponseEntity.ok(new ApiResponse<>(true, "Facility monthly report summary retrieved successfully", response));
    }

    @GetMapping("/persons/{personId}/monthly-reports")
    public ResponseEntity<ApiResponse<MonthlyReportResponse>> getMonthlySummary(
            @PathVariable String personId,
            @RequestParam int year,
            @RequestParam int month) {
        MonthlyReportResponse response = monthlyReportService.getMonthlySummary(personId, year, month);
        return ResponseEntity.ok(new ApiResponse<>(true, "Monthly report summary retrieved successfully", response));
    }

    @GetMapping("/persons/{personId}/monthly-reports/{year}/{month}")
    public ResponseEntity<ApiResponse<MonthlyReportResponse>> getMonthlySummaryByPath(
            @PathVariable String personId,
            @PathVariable int year,
            @PathVariable int month) {
        MonthlyReportResponse response = monthlyReportService.getMonthlySummary(personId, year, month);
        return ResponseEntity.ok(new ApiResponse<>(true, "Monthly report summary retrieved successfully", response));
    }
}

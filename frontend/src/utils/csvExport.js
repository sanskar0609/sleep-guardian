import { formatDuration } from './formatDuration';

/**
 * Escapes a cell value for CSV format.
 */
function escapeCSV(val) {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

/**
 * Initiates a browser download of a CSV file.
 * @param {string} filename - The desired file name (e.g., "report.csv")
 * @param {Array<Array<any>>} rows - 2D array of rows
 */
export function downloadCSV(filename, rows) {
  const csvContent = rows
    .map(row => row.map(escapeCSV).join(','))
    .join('\r\n');

  // Prepend UTF-8 BOM so Excel and other spreadsheet viewers render correctly
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports an individual resident's daily report.
 */
export function exportIndividualDailyReport(resident, report) {
  const dateStr = report.date || 'Report';
  const residentName = resident ? resident.name : (report.personName || 'Resident');
  const safeName = residentName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${safeName}_Daily_Sleep_Report_${dateStr}.csv`;

  const durationMin = report.durationMinutes || 0;
  const awakeMin = report.awakeMinutes != null ? report.awakeMinutes : Math.max(0, 1440 - durationMin);

  const rows = [
    ['SLEEPGUARDIAN AI - RESIDENT DAILY SLEEP & TELEMETRY REPORT'],
    ['Generated On', new Date().toLocaleString()],
    [''],
    ['RESIDENT INFORMATION'],
    ['Name', residentName],
    ['Room', resident ? resident.room : 'N/A'],
    ['Bed', resident ? resident.bed : 'N/A'],
    ['Guardian', resident ? resident.guardianName : 'N/A'],
    ['Guardian Contact', resident ? resident.guardianContact : 'N/A'],
    [''],
    ['DAILY SLEEP METRICS'],
    ['Metric', 'Value', 'Formatted / Units'],
    ['Report Date', dateStr, 'YYYY-MM-DD'],
    ['Total Sleep Duration', durationMin, formatDuration(durationMin)],
    ['Total Awake Timing', awakeMin, formatDuration(awakeMin)],
    ['Sleep Efficiency', `${report.efficiencyPct ? Math.round(report.efficiencyPct) : 0}%`, 'Percentage (%)'],
    ['Sleep Interruptions', report.interruptions || 0, 'Occurrences'],
    ['Movement Score Avg', report.movementAvg !== undefined ? Number(report.movementAvg).toFixed(3) : '0.000', 'Arbitrary Units (0-1)'],
    ['Data Available', report.hasData !== false ? 'YES' : 'NO', 'Tracking Status']
  ];

  downloadCSV(filename, rows);
}

/**
 * Exports an individual resident's monthly report including summary and day-by-day logs.
 */
export function exportIndividualMonthlyReport(resident, monthlyReport, dailyReports = []) {
  const residentName = resident ? resident.name : 'Resident';
  const safeName = residentName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const monthName = monthlyReport.monthName || `Month_${monthlyReport.month}`;
  const year = monthlyReport.year || 2026;
  const filename = `${safeName}_Monthly_Sleep_Report_${monthName}_${year}.csv`;

  const avgSleep = monthlyReport.averageSleepMinutes || 0;
  const avgAwake = monthlyReport.averageAwakeMinutes != null ? monthlyReport.averageAwakeMinutes : Math.max(0, 1440 - avgSleep);

  const rows = [
    ['SLEEPGUARDIAN AI - RESIDENT MONTHLY SLEEP & TELEMETRY SUMMARY'],
    ['Generated On', new Date().toLocaleString()],
    [''],
    ['RESIDENT INFORMATION'],
    ['Name', residentName],
    ['Room', resident ? resident.room : 'N/A'],
    ['Bed', resident ? resident.bed : 'N/A'],
    [''],
    ['MONTHLY AGGREGATE SUMMARY', `${monthName.toUpperCase()} ${year}`],
    ['Metric', 'Value', 'Formatted / Description'],
    ['Days Monitored with Sleep Data', monthlyReport.daysWithSleepData || 0, 'Days'],
    ['Average Sleep Duration', avgSleep, formatDuration(avgSleep)],
    ['Average Awake Timing', avgAwake, formatDuration(avgAwake)],
    ['Peak Sleep Duration', monthlyReport.maximumSleepMinutes || 0, formatDuration(monthlyReport.maximumSleepMinutes || 0)],
    ['Shortest Sleep Duration', monthlyReport.minimumSleepMinutes || 0, formatDuration(monthlyReport.minimumSleepMinutes || 0)],
    ['Average Bedtime', monthlyReport.averageSleepTime || 'N/A', '24-hour clock'],
    ['Average Wakeup Time', monthlyReport.averageWakeTime || 'N/A', '24-hour clock'],
    ['Average Sleep Efficiency', `${monthlyReport.averageEfficiencyPct ? Math.round(monthlyReport.averageEfficiencyPct) : 0}%`, 'Percentage (%)'],
    ['Average Daily Interruptions', monthlyReport.averageInterruptions != null ? Number(monthlyReport.averageInterruptions).toFixed(1) : 0, 'Count'],
    ['Average Movement Score', monthlyReport.averageMovement != null ? Number(monthlyReport.averageMovement).toFixed(3) : '0.000', 'Score'],
    ['Longitudinal Sleep Trend', monthlyReport.trend || 'STABLE', 'Status'],
    [''],
    ['DAILY LOGS FOR THE MONTH'],
    ['Date', 'Sleep Duration (min)', 'Sleep Duration (Formatted)', 'Awake Timing (min)', 'Awake Timing (Formatted)', 'Efficiency (%)', 'Interruptions', 'Movement Avg']
  ];

  if (dailyReports && dailyReports.length > 0) {
    const sorted = [...dailyReports].sort((a, b) => a.date.localeCompare(b.date));
    sorted.forEach(rep => {
      const dur = rep.durationMinutes || 0;
      const awake = rep.awakeMinutes != null ? rep.awakeMinutes : Math.max(0, 1440 - dur);
      rows.push([
        rep.date,
        dur,
        formatDuration(dur),
        awake,
        formatDuration(awake),
        rep.efficiencyPct ? `${Math.round(rep.efficiencyPct)}%` : '0%',
        rep.interruptions != null ? rep.interruptions : 0,
        rep.movementAvg != null ? Number(rep.movementAvg).toFixed(3) : '0.000'
      ]);
    });
  } else {
    rows.push(['No daily reports generated for this month', '', '', '', '', '', '', '']);
  }

  downloadCSV(filename, rows);
}

/**
 * Exports facility-wide (all residents) consolidated daily report.
 */
export function exportFacilityDailyReport(facilityReport) {
  const dateStr = facilityReport.date || 'Facility';
  const filename = `Facility_Consolidated_Daily_Sleep_Report_${dateStr}.csv`;

  const avgSleep = facilityReport.averageSleepMinutes || 0;
  const avgAwake = facilityReport.averageAwakeMinutes != null ? facilityReport.averageAwakeMinutes : Math.max(0, 1440 - avgSleep);

  const rows = [
    ['SLEEPGUARDIAN AI - FACILITY CONSOLIDATED DAILY SLEEP REPORT'],
    ['Generated On', new Date().toLocaleString()],
    ['Target Date', dateStr],
    ['Total Registered Residents', facilityReport.totalResidents || 0],
    ['Monitored Residents (With Sleep Data)', facilityReport.monitoredResidents || 0],
    ['Facility Average Sleep Duration', formatDuration(avgSleep)],
    ['Facility Average Awake Timing', formatDuration(avgAwake)],
    ['Facility Average Sleep Efficiency', `${facilityReport.averageEfficiencyPct ? Math.round(facilityReport.averageEfficiencyPct) : 0}%`],
    ['Total Facility Interruptions', facilityReport.totalInterruptions || 0],
    [''],
    ['RESIDENT BREAKDOWN'],
    [
      'Resident Name',
      'Room',
      'Bed',
      'Status',
      'Sleep Duration (min)',
      'Sleep Duration (Formatted)',
      'Awake Timing (min)',
      'Awake Timing (Formatted)',
      'Efficiency (%)',
      'Interruptions',
      'Movement Score'
    ]
  ];

  const residents = facilityReport.residents || [];
  residents.forEach(res => {
    const dur = res.durationMinutes || 0;
    const awake = res.awakeMinutes != null ? res.awakeMinutes : Math.max(0, 1440 - dur);
    rows.push([
      res.personName || 'Resident',
      res.room || 'N/A',
      res.bed || 'N/A',
      res.hasData ? 'MONITORED' : 'NO DATA',
      dur,
      formatDuration(dur),
      awake,
      formatDuration(awake),
      res.efficiencyPct ? `${Math.round(res.efficiencyPct)}%` : '0%',
      res.interruptions != null ? res.interruptions : 0,
      res.movementAvg != null ? Number(res.movementAvg).toFixed(3) : '0.000'
    ]);
  });

  downloadCSV(filename, rows);
}

/**
 * Exports facility-wide (all residents) consolidated monthly report.
 */
export function exportFacilityMonthlyReport(facilityReport) {
  const monthName = facilityReport.monthName || `Month_${facilityReport.month}`;
  const year = facilityReport.year || 2026;
  const filename = `Facility_Consolidated_Monthly_Sleep_Report_${monthName}_${year}.csv`;

  const avgSleep = facilityReport.averageSleepMinutes || 0;
  const avgAwake = facilityReport.averageAwakeMinutes != null ? facilityReport.averageAwakeMinutes : Math.max(0, 1440 - avgSleep);

  const rows = [
    ['SLEEPGUARDIAN AI - FACILITY CONSOLIDATED MONTHLY SLEEP REPORT'],
    ['Generated On', new Date().toLocaleString()],
    ['Target Period', `${monthName.toUpperCase()} ${year}`],
    ['Total Registered Residents', facilityReport.totalResidents || 0],
    ['Active Monitored Residents', facilityReport.activeResidents || 0],
    ['Facility Average Sleep Duration', formatDuration(avgSleep)],
    ['Facility Average Awake Timing', formatDuration(avgAwake)],
    ['Facility Average Sleep Efficiency', `${facilityReport.averageEfficiencyPct ? Math.round(facilityReport.averageEfficiencyPct) : 0}%`],
    [''],
    ['RESIDENT MONTHLY SUMMARIES'],
    [
      'Resident Name',
      'Room',
      'Bed',
      'Days Monitored',
      'Avg Sleep (min)',
      'Avg Sleep (Formatted)',
      'Avg Awake (min)',
      'Avg Awake (Formatted)',
      'Peak Sleep (Formatted)',
      'Min Sleep (Formatted)',
      'Avg Bedtime',
      'Avg Wakeup',
      'Avg Efficiency (%)',
      'Avg Interruptions',
      'Avg Movement Score',
      'Sleep Trend'
    ]
  ];

  const residents = facilityReport.residents || [];
  residents.forEach(res => {
    const avgS = res.averageSleepMinutes || 0;
    const avgA = res.averageAwakeMinutes != null ? res.averageAwakeMinutes : Math.max(0, 1440 - avgS);
    rows.push([
      res.personName || 'Resident',
      res.room || 'N/A',
      res.bed || 'N/A',
      res.daysWithSleepData || 0,
      avgS,
      formatDuration(avgS),
      avgA,
      formatDuration(avgA),
      formatDuration(res.maximumSleepMinutes || 0),
      formatDuration(res.minimumSleepMinutes || 0),
      res.averageSleepTime || 'N/A',
      res.averageWakeTime || 'N/A',
      res.averageEfficiencyPct ? `${Math.round(res.averageEfficiencyPct)}%` : '0%',
      res.averageInterruptions != null ? Number(res.averageInterruptions).toFixed(1) : 0,
      res.averageMovement != null ? Number(res.averageMovement).toFixed(3) : '0.000',
      res.trend || 'STABLE'
    ]);
  });

  downloadCSV(filename, rows);
}


import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { reportApi } from '../api/reportApi';
import { personApi } from '../api/personApi';
import PageHeader from '../components/layout/PageHeader';
import DailyReportCard from '../components/reports/DailyReportCard';
import MonthlyReportCard from '../components/reports/MonthlyReportCard';
import SleepDurationChart from '../components/reports/SleepDurationChart';
import SleepEfficiencyChart from '../components/reports/SleepEfficiencyChart';
import Loading from '../components/common/Loading';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import { formatDuration } from '../utils/formatDuration';
import { formatDate } from '../utils/formatDate';
import {
  exportIndividualDailyReport,
  exportIndividualMonthlyReport,
  exportFacilityDailyReport,
  exportFacilityMonthlyReport
} from '../utils/csvExport';
import { 
  FileText, 
  Calendar, 
  User, 
  Users, 
  Building, 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle,
  BarChart2,
  Download,
  Search,
  Moon,
  Sun,
  Activity,
  Compass,
  CheckCircle2,
  Clock
} from 'lucide-react';

const Reports = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Scope: 'individual' (Person-Wise) or 'facility' (All Residents / Whole Facility)
  const [scope, setScope] = useState('individual');

  // Tab: 'daily' or 'monthly'
  const [activeTab, setActiveTab] = useState('daily');

  // Resident selection
  const [residents, setResidents] = useState([]);
  const [selectedPersonId, setSelectedPersonId] = useState('');

  // Daily State (Person-Wise)
  const [dailyReports, setDailyReports] = useState([]);
  const [generateDate, setGenerateDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  });
  const [generatingReport, setGeneratingReport] = useState(false);
  const [genSuccessMsg, setGenSuccessMsg] = useState('');
  const [genErrorMsg, setGenErrorMsg] = useState('');

  // Monthly State (Person-Wise)
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(8); // 1-indexed (8 = August)
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [loadingMonthly, setLoadingMonthly] = useState(false);

  // Facility-Wide State
  const [facilityDailyDate, setFacilityDailyDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  });
  const [facilityDaily, setFacilityDaily] = useState(null);
  const [loadingFacilityDaily, setLoadingFacilityDaily] = useState(false);
  const [generatingFacilityDaily, setGeneratingFacilityDaily] = useState(false);
  const [facilityDailySuccessMsg, setFacilityDailySuccessMsg] = useState('');
  const [facilityDailyErrorMsg, setFacilityDailyErrorMsg] = useState('');

  const [facilityMonthly, setFacilityMonthly] = useState(null);
  const [loadingFacilityMonthly, setLoadingFacilityMonthly] = useState(false);

  // Search filter for facility tables
  const [tableSearch, setTableSearch] = useState('');

  // Currently selected resident object
  const selectedResident = useMemo(() => {
    return residents.find(r => r.id === selectedPersonId) || null;
  }, [residents, selectedPersonId]);

  // Fetch all accessible residents on mount
  useEffect(() => {
    const fetchResidents = async () => {
      try {
        const res = await personApi.getPersons();
        const list = res.data || [];
        setResidents(list);
        if (list.length > 0) {
          setSelectedPersonId(list[0].id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error('Error fetching persons in reports:', err);
        setError(t('common.error'));
        setLoading(false);
      }
    };
    fetchResidents();
  }, [t]);

  // Fetch individual reports when resident or month changes
  const fetchIndividualReports = useCallback(async () => {
    if (!selectedPersonId) return;
    setLoading(true);
    setError(null);
    try {
      const dailyRes = await reportApi.getDailyReports(selectedPersonId);
      setDailyReports(dailyRes.data || []);
      
      setLoadingMonthly(true);
      try {
        const monthlyRes = await reportApi.getMonthlyReport(selectedPersonId, selectedYear, selectedMonth);
        setMonthlyReport(monthlyRes.data || null);
      } catch (mErr) {
        console.error('Error fetching monthly report:', mErr);
        setMonthlyReport(null);
      } finally {
        setLoadingMonthly(false);
      }
    } catch (err) {
      console.error('Error fetching individual reports:', err);
      setError(t('common.error'));
    } finally {
      setLoading(false);
    }
  }, [selectedPersonId, selectedYear, selectedMonth, t]);

  useEffect(() => {
    if (scope === 'individual' && selectedPersonId) {
      fetchIndividualReports();
    }
  }, [scope, selectedPersonId, fetchIndividualReports]);

  // Fetch Facility Daily Report
  const fetchFacilityDaily = useCallback(async (date) => {
    setLoadingFacilityDaily(true);
    setFacilityDailyErrorMsg('');
    try {
      const res = await reportApi.getFacilityDailyReport(date);
      setFacilityDaily(res.data || null);
    } catch (err) {
      console.error('Error fetching facility daily report:', err);
      setFacilityDailyErrorMsg(t('common.error'));
    } finally {
      setLoadingFacilityDaily(false);
    }
  }, [t]);

  // Fetch Facility Monthly Report
  const fetchFacilityMonthly = useCallback(async (year, month) => {
    setLoadingFacilityMonthly(true);
    try {
      const res = await reportApi.getFacilityMonthlyReport(year, month);
      setFacilityMonthly(res.data || null);
    } catch (err) {
      console.error('Error fetching facility monthly report:', err);
      setFacilityMonthly(null);
    } finally {
      setLoadingFacilityMonthly(false);
    }
  }, []);

  // Trigger facility fetches when switching to facility scope
  useEffect(() => {
    if (scope === 'facility') {
      if (activeTab === 'daily') {
        fetchFacilityDaily(facilityDailyDate);
      } else {
        fetchFacilityMonthly(selectedYear, selectedMonth);
      }
    }
  }, [scope, activeTab, facilityDailyDate, selectedYear, selectedMonth, fetchFacilityDaily, fetchFacilityMonthly]);

  // Handle individual daily report generation
  const handleGenerateReport = async (e) => {
    e.preventDefault();
    if (!selectedPersonId || !generateDate) return;
    
    setGeneratingReport(true);
    setGenSuccessMsg('');
    setGenErrorMsg('');

    try {
      await reportApi.generateDailyReport(selectedPersonId, generateDate);
      setGenSuccessMsg(t('common.saved'));
      const dailyRes = await reportApi.getDailyReports(selectedPersonId);
      setDailyReports(dailyRes.data || []);
    } catch (err) {
      console.error('Error generating report:', err);
      setGenErrorMsg(err.response?.data?.message || t('common.error'));
    } finally {
      setGeneratingReport(false);
    }
  };

  // Handle facility-wide daily report batch generation
  const handleGenerateFacilityDaily = async (e) => {
    e.preventDefault();
    if (!facilityDailyDate) return;

    setGeneratingFacilityDaily(true);
    setFacilityDailySuccessMsg('');
    setFacilityDailyErrorMsg('');

    try {
      const res = await reportApi.generateFacilityDailyReport(facilityDailyDate);
      setFacilityDaily(res.data || null);
      setFacilityDailySuccessMsg(t('common.saved'));
    } catch (err) {
      console.error('Error generating facility daily reports:', err);
      setFacilityDailyErrorMsg(t('common.error'));
    } finally {
      setGeneratingFacilityDaily(false);
    }
  };

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    const nextMonthVal = selectedMonth === 12 ? 1 : selectedMonth + 1;
    const nextYearVal = selectedMonth === 12 ? selectedYear + 1 : selectedYear;

    if (nextYearVal > 2026 || (nextYearVal === 2026 && nextMonthVal > 8)) {
      return;
    }

    setSelectedMonth(nextMonthVal);
    setSelectedYear(nextYearVal);
  };

  const currentMonthDailyReports = useMemo(() => {
    return dailyReports.filter(report => {
      const [year, month] = report.date.split('-');
      return parseInt(year) === selectedYear && parseInt(month) === selectedMonth;
    });
  }, [dailyReports, selectedYear, selectedMonth]);

  // Localized month name
  const localizedMonthName = t(`reports.months.${selectedMonth}`);

  // Filtered resident list in facility tables
  const filteredFacilityDailyResidents = useMemo(() => {
    if (!facilityDaily?.residents) return [];
    if (!tableSearch.trim()) return facilityDaily.residents;
    const q = tableSearch.toLowerCase();
    return facilityDaily.residents.filter(r => 
      (r.personName && r.personName.toLowerCase().includes(q)) ||
      (r.room && r.room.toLowerCase().includes(q)) ||
      (r.bed && r.bed.toLowerCase().includes(q))
    );
  }, [facilityDaily, tableSearch]);

  const filteredFacilityMonthlyResidents = useMemo(() => {
    if (!facilityMonthly?.residents) return [];
    if (!tableSearch.trim()) return facilityMonthly.residents;
    const q = tableSearch.toLowerCase();
    return facilityMonthly.residents.filter(r => 
      (r.personName && r.personName.toLowerCase().includes(q)) ||
      (r.room && r.room.toLowerCase().includes(q)) ||
      (r.bed && r.bed.toLowerCase().includes(q))
    );
  }, [facilityMonthly, tableSearch]);

  // Download Handler for Individual
  const handleDownloadIndividual = () => {
    if (activeTab === 'daily') {
      const targetRep = dailyReports.find(r => r.date === generateDate) || (dailyReports.length > 0 ? dailyReports[0] : null);
      if (targetRep) {
        exportIndividualDailyReport(selectedResident, targetRep);
      } else {
        exportIndividualDailyReport(selectedResident, { date: generateDate, durationMinutes: 0, awakeMinutes: 1440, efficiencyPct: 0, interruptions: 0, movementAvg: 0 });
      }
    } else {
      if (monthlyReport) {
        exportIndividualMonthlyReport(selectedResident, monthlyReport, currentMonthDailyReports);
      }
    }
  };

  // Download Handler for Facility
  const handleDownloadFacility = () => {
    if (activeTab === 'daily') {
      if (facilityDaily) {
        exportFacilityDailyReport(facilityDaily);
      }
    } else {
      if (facilityMonthly) {
        exportFacilityMonthlyReport(facilityMonthly);
      }
    }
  };

  if (loading && residents.length === 0) {
    return <Loading fullPage />;
  }

  if (error && residents.length === 0) {
    return <ErrorMessage message={error} onRetry={fetchIndividualReports} />;
  }

  if (residents.length === 0) {
    return (
      <EmptyState 
        title={t('reports.noReports')} 
        description={t('reports.noReportsDesc')}
      />
    );
  }

  return (
    <div className="space-y-6 font-sans">
      <PageHeader 
        category={t('reports.category')}
        title={t('reports.title')} 
        description={t('reports.subtitle')}
      />

      {/* TOP SCOPE SELECTOR: Person-Wise vs All Residents */}
      <div className="bg-white border border-slate-200/80 p-2.5 rounded-2xl shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Scope Pills */}
        <div className="bg-slate-100 p-1 rounded-xl border border-slate-200/60 flex space-x-1">
          <button
            onClick={() => setScope('individual')}
            className={`flex items-center space-x-2 px-4 py-2 text-xs font-mono font-bold rounded-lg transition-all ${
              scope === 'individual'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>{t('reports.personWise')}</span>
          </button>

          <button
            onClick={() => setScope('facility')}
            className={`flex items-center space-x-2 px-4 py-2 text-xs font-mono font-bold rounded-lg transition-all ${
              scope === 'facility'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            <span>{t('reports.facilityWide')}</span>
          </button>
        </div>

        {/* Sub-tab Switcher: Daily vs Monthly */}
        <div className="flex items-center space-x-2">
          <div className="bg-slate-100 p-1 rounded-xl border border-slate-200/60 flex space-x-1">
            <button
              onClick={() => setActiveTab('daily')}
              className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-lg transition-all ${
                activeTab === 'daily'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              {t('reports.dailyAudit')}
            </button>
            <button
              onClick={() => setActiveTab('monthly')}
              className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-lg transition-all ${
                activeTab === 'monthly'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              {t('reports.monthlySummary')}
            </button>
          </div>

          {/* Quick Export Button in Header */}
          <button
            onClick={scope === 'individual' ? handleDownloadIndividual : handleDownloadFacility}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-xs font-bold rounded-xl transition-all shadow-xs"
            title="Download CSV Report"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('common.export')} CSV</span>
          </button>
        </div>
      </div>

      {/* SECONDARY SELECTOR BAR (Resident dropdown if Person-Wise, or Facility Summary Badge) */}
      {scope === 'individual' ? (
        <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-xs flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200/70 text-blue-600 flex items-center justify-center flex-shrink-0 shadow-2xs">
              <User className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider block">{t('reports.selectResident')}</span>
              <select
                value={selectedPersonId}
                onChange={(e) => setSelectedPersonId(e.target.value)}
                className="font-bold text-slate-900 border-none p-0 bg-transparent focus:ring-0 focus:outline-none cursor-pointer text-sm"
              >
                {residents.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({t('dashboard.room')} {r.room || 'N/A'}, {t('dashboard.bed')} {r.bed || 'N/A'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-3 text-xs font-mono text-slate-500">
            <span className="bg-slate-50 px-2 py-1 rounded-md border border-slate-200/70">{t('dashboard.room')}: <strong className="text-slate-900">{selectedResident?.room || 'N/A'}</strong></span>
            <span className="bg-slate-50 px-2 py-1 rounded-md border border-slate-200/70">{t('dashboard.bed')}: <strong className="text-slate-900">{selectedResident?.bed || 'N/A'}</strong></span>
            <span className="bg-slate-50 px-2 py-1 rounded-md border border-slate-200/70">{t('residentDetails.guardian')}: <strong className="text-slate-900">{selectedResident?.guardianName || 'N/A'}</strong></span>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 p-4 rounded-2xl shadow-xs flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200/70 text-indigo-600 flex items-center justify-center flex-shrink-0 shadow-2xs">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider block">{t('reports.facilityWide')}</span>
              <h3 className="font-bold text-slate-900 text-sm">{t('reports.title')}</h3>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-xs font-mono text-slate-500">
            <span className="bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200/70">
              {t('reports.facilityMetrics.totalResidents')}: <strong className="text-blue-700 font-bold ml-1">{residents.length}</strong>
            </span>
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-semibold">{t('common.verified')}</span>
            </span>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SCOPE 1: PERSON-WISE REPORT VIEW                             */}
      {/* ============================================================ */}
      {scope === 'individual' && (
        <>
          {activeTab === 'daily' ? (
            <div className="space-y-6">
              {/* Daily Report Generator Form */}
              <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider font-mono">
                      {t('reports.generateDailyReport')}: <span className="text-blue-600">{selectedResident?.name || 'Resident'}</span>
                    </h3>
                  </div>
                  <button
                    onClick={handleDownloadIndividual}
                    className="flex items-center space-x-1.5 text-xs font-mono font-bold text-slate-600 hover:text-blue-600 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t('reports.downloadDailyReport')}</span>
                  </button>
                </div>
                
                <form onSubmit={handleGenerateReport} className="flex flex-col sm:flex-row items-end gap-3 max-w-lg">
                  <div className="flex-1 space-y-1 w-full">
                    <label className="text-[11px] font-mono font-bold text-slate-500 uppercase tracking-wide">{t('reports.reportDate')}</label>
                    <input
                      type="date"
                      required
                      value={generateDate}
                      onChange={(e) => setGenerateDate(e.target.value)}
                      className="block w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={generatingReport}
                    className="flex items-center justify-center space-x-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition shadow-xs disabled:opacity-50 w-full sm:w-auto"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>{generatingReport ? t('reports.generating') : t('reports.generateDailyReport')}</span>
                  </button>
                </form>

                {/* Banner Feedbacks */}
                {genSuccessMsg && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{genSuccessMsg}</span>
                  </div>
                )}
                {genErrorMsg && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    <span>{genErrorMsg}</span>
                  </div>
                )}
              </div>

              {/* Historical Daily Reports Grid */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider">
                    {t('reports.dailyAudit')} ({selectedResident?.name || 'Resident'})
                  </h3>
                  <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/60">{dailyReports.length} {t('common.verified')}</span>
                </div>
                {dailyReports.length === 0 ? (
                  <EmptyState 
                    title={t('reports.noReports')} 
                    description={t('reports.noReportsDesc')}
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {[...dailyReports]
                      .sort((a, b) => new Date(b.date) - new Date(a.date))
                      .map((rep) => (
                        <DailyReportCard 
                          key={rep.id || rep.date} 
                          report={rep} 
                          onDownload={(r) => exportIndividualDailyReport(selectedResident, r)}
                        />
                      ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Monthly Month/Year navigation bar */}
              <div className="bg-white border border-slate-200/80 px-5 py-3.5 rounded-2xl shadow-xs flex items-center justify-between">
                <button
                  onClick={handlePrevMonth}
                  className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-700" />
                </button>
                <div className="text-center">
                  <h3 className="font-bold text-slate-900 text-sm font-mono tracking-wide">
                    {localizedMonthName.toUpperCase()} {selectedYear}
                  </h3>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {selectedResident?.name || 'Resident'}
                  </span>
                </div>
                <button
                  onClick={handleNextMonth}
                  disabled={selectedYear === 2026 && selectedMonth === 8}
                  className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition disabled:opacity-30 disabled:hover:bg-slate-50"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4 text-slate-700" />
                </button>
              </div>

              {loadingMonthly ? (
                <div className="p-12 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-center">
                  <Loading size="md" />
                </div>
              ) : monthlyReport && monthlyReport.daysWithSleepData > 0 ? (
                <div className="space-y-6">
                  {/* Monthly stats card summaries with CSV Download button */}
                  <MonthlyReportCard 
                    report={monthlyReport} 
                    onDownload={() => exportIndividualMonthlyReport(selectedResident, monthlyReport, currentMonthDailyReports)}
                  />

                  {/* Monthly Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Sleep durations chart */}
                    <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs space-y-4">
                      <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
                        <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
                          <Calendar className="w-3.5 h-3.5" />
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs font-mono uppercase tracking-wider">{t('reports.durationChartTitle')}</h4>
                      </div>
                      <SleepDurationChart 
                        dailyReports={currentMonthDailyReports} 
                        year={selectedYear} 
                        month={selectedMonth} 
                      />
                    </div>

                    {/* Sleep efficiency chart */}
                    <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs space-y-4">
                      <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
                        <div className="w-6 h-6 rounded-md bg-teal-50 text-teal-600 flex items-center justify-center">
                          <BarChart2 className="w-3.5 h-3.5" />
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs font-mono uppercase tracking-wider">{t('reports.efficiencyChartTitle')}</h4>
                      </div>
                      <SleepEfficiencyChart 
                        dailyReports={currentMonthDailyReports} 
                        year={selectedYear} 
                        month={selectedMonth} 
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState
                  title={t('reports.noReports')}
                  description={t('reports.noReportsDesc')}
                />
              )}
            </div>
          )}
        </>
      )}

      {/* ============================================================ */}
      {/* SCOPE 2: WHOLE FACILITY REPORT VIEW (ALL RESIDENTS)          */}
      {/* ============================================================ */}
      {scope === 'facility' && (
        <>
          {activeTab === 'daily' ? (
            <div className="space-y-6">
              {/* Facility Daily Generator & Date Selector */}
              <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider font-mono">
                      {t('reports.downloadFacilityDaily')}
                    </h3>
                  </div>
                  <button
                    onClick={() => exportFacilityDailyReport(facilityDaily || { date: facilityDailyDate, residents: [] })}
                    disabled={!facilityDaily}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-xs disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t('reports.downloadFacilityDaily')}</span>
                  </button>
                </div>

                <form onSubmit={handleGenerateFacilityDaily} className="flex flex-col sm:flex-row items-end gap-3 max-w-lg">
                  <div className="flex-1 space-y-1 w-full">
                    <label className="text-[11px] font-mono font-bold text-slate-500 uppercase tracking-wide">{t('reports.facilityDailyDate')}</label>
                    <input
                      type="date"
                      required
                      value={facilityDailyDate}
                      onChange={(e) => {
                        setFacilityDailyDate(e.target.value);
                        fetchFacilityDaily(e.target.value);
                      }}
                      className="block w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={generatingFacilityDaily}
                    className="flex items-center justify-center space-x-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition shadow-xs disabled:opacity-50 w-full sm:w-auto"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>{generatingFacilityDaily ? t('reports.generating') : t('reports.generateFacilityDaily')}</span>
                  </button>
                </form>

                {facilityDailySuccessMsg && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{facilityDailySuccessMsg}</span>
                  </div>
                )}
                {facilityDailyErrorMsg && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    <span>{facilityDailyErrorMsg}</span>
                  </div>
                )}
              </div>

              {loadingFacilityDaily ? (
                <div className="p-12 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-center">
                  <Loading size="md" />
                </div>
              ) : facilityDaily ? (
                <div className="space-y-6">
                  {/* Facility Daily KPI Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1 border-t-2 border-t-indigo-500">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">{t('reports.facilityMetrics.totalResidents')}</span>
                        <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                          <Users className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <h3 className="text-xl font-bold font-mono text-slate-900">
                        {facilityDaily.monitoredResidents} <span className="text-xs text-slate-400 font-normal">/ {facilityDaily.totalResidents}</span>
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono">{t('reports.dailyAudit')}: {facilityDaily.date}</p>
                    </div>

                    <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1 border-t-2 border-t-teal-500">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">{t('reports.facilityMetrics.facilityAvgSleep')}</span>
                        <div className="p-1.5 rounded-lg bg-teal-50 text-teal-600 border border-teal-100">
                          <Moon className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <h3 className="text-xl font-bold font-mono text-teal-700">
                        {formatDuration(facilityDaily.averageSleepMinutes, 'minutes', t)}
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono">{t('reports.metrics.averageSleep')}</p>
                    </div>

                    <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1 border-t-2 border-t-amber-500">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">{t('reports.facilityMetrics.facilityAvgAwake')}</span>
                        <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
                          <Sun className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <h3 className="text-xl font-bold font-mono text-amber-700">
                        {formatDuration(facilityDaily.averageAwakeMinutes, 'minutes', t)}
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono">{t('reports.metrics.averageAwake')}</p>
                    </div>

                    <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1 border-t-2 border-t-sky-500">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">{t('reports.facilityMetrics.facilityAvgEfficiency')}</span>
                        <div className="p-1.5 rounded-lg bg-sky-50 text-sky-600 border border-sky-100">
                          <Compass className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <h3 className="text-xl font-bold font-mono text-sky-700">
                        {Math.round(facilityDaily.averageEfficiencyPct || 0)}%
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono">{t('reports.metrics.interruptions')}: {facilityDaily.totalInterruptions || 0}</p>
                    </div>
                  </div>

                  {/* Consolidated Table of All Residents */}
                  <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs font-mono uppercase tracking-wider">
                          {t('reports.dailyBreakdown', { count: facilityDaily.residents?.length || 0 })}
                        </h4>
                        <p className="text-[11px] text-slate-500 font-mono">{facilityDaily.date}</p>
                      </div>

                      {/* Search in table */}
                      <div className="relative w-full sm:w-64">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder={t('reports.searchFacilityTable')}
                          value={tableSearch}
                          onChange={(e) => setTableSearch(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs font-sans">
                        <thead className="bg-slate-50/80 border-b border-slate-200/80 font-mono text-[10px] text-slate-500 uppercase tracking-wider">
                          <tr>
                            <th className="py-3 px-4">{t('residents.table.resident')}</th>
                            <th className="py-3 px-4">{t('residents.table.roomBed')}</th>
                            <th className="py-3 px-4">{t('reports.metrics.sleepDuration')}</th>
                            <th className="py-3 px-4">{t('reports.metrics.awakeTiming')}</th>
                            <th className="py-3 px-4">{t('reports.metrics.efficiency')}</th>
                            <th className="py-3 px-4">{t('reports.metrics.interruptions')}</th>
                            <th className="py-3 px-4">{t('reports.metrics.movement')}</th>
                            <th className="py-3 px-4">{t('common.status')}</th>
                            <th className="py-3 px-4 text-right">{t('common.export')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono">
                          {filteredFacilityDailyResidents.length === 0 ? (
                            <tr>
                              <td colSpan="9" className="py-8 text-center text-slate-400 text-xs">
                                {t('reports.noReportsDesc')}
                              </td>
                            </tr>
                          ) : (
                            filteredFacilityDailyResidents.map((res) => {
                              const dur = res.durationMinutes || 0;
                              const awake = res.awakeMinutes != null ? res.awakeMinutes : Math.max(0, 1440 - dur);
                              return (
                                <tr key={res.personId} className="hover:bg-slate-50/80 transition">
                                  <td className="py-3 px-4">
                                    <div className="font-bold text-slate-900 font-sans">{res.personName || 'Resident'}</div>
                                    <span className="text-[10px] text-slate-400">{res.personId}</span>
                                  </td>
                                  <td className="py-3 px-4 text-slate-600">
                                    {t('dashboard.room')} {res.room || 'N/A'} • {t('dashboard.bed')} {res.bed || 'N/A'}
                                  </td>
                                  <td className="py-3 px-4 font-bold text-teal-700">
                                    {res.hasData ? formatDuration(dur, 'minutes', t) : <span className="text-slate-400 font-normal">--</span>}
                                  </td>
                                  <td className="py-3 px-4 font-bold text-amber-700">
                                    {res.hasData ? formatDuration(awake, 'minutes', t) : <span className="text-slate-400 font-normal">--</span>}
                                  </td>
                                  <td className="py-3 px-4">
                                    {res.hasData ? (
                                      <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                                        {Math.round(res.efficiencyPct || 0)}%
                                      </span>
                                    ) : (
                                      <span className="text-slate-400">--</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-slate-700">
                                    {res.hasData ? (res.interruptions || 0) : '--'}
                                  </td>
                                  <td className="py-3 px-4 text-slate-700">
                                    {res.hasData && res.movementAvg !== undefined ? Number(res.movementAvg).toFixed(3) : '--'}
                                  </td>
                                  <td className="py-3 px-4">
                                    {res.hasData ? (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        {t('common.verified')}
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-50 text-slate-400 border border-slate-200">
                                        --
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <button
                                      onClick={() => exportIndividualDailyReport({ name: res.personName, room: res.room, bed: res.bed }, { date: facilityDaily.date, ...res })}
                                      title="Download Resident Daily CSV"
                                      className="p-1.5 hover:bg-blue-50 text-slate-400 hover:text-blue-600 rounded-lg transition inline-flex items-center justify-center"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState
                  title={t('reports.noReports')}
                  description={t('reports.noReportsDesc')}
                />
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Monthly Navigator for Facility */}
              <div className="bg-white border border-slate-200/80 px-5 py-3.5 rounded-2xl shadow-xs flex items-center justify-between">
                <button
                  onClick={handlePrevMonth}
                  className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-700" />
                </button>
                <div className="text-center">
                  <h3 className="font-bold text-slate-900 text-sm font-mono tracking-wide">
                    {localizedMonthName.toUpperCase()} {selectedYear}
                  </h3>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {t('reports.facilityWide')} {t('reports.monthlySummary')}
                  </span>
                </div>
                <button
                  onClick={handleNextMonth}
                  disabled={selectedYear === 2026 && selectedMonth === 8}
                  className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition disabled:opacity-30 disabled:hover:bg-slate-50"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4 text-slate-700" />
                </button>
              </div>

              {loadingFacilityMonthly ? (
                <div className="p-12 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-center">
                  <Loading size="md" />
                </div>
              ) : facilityMonthly ? (
                <div className="space-y-6">
                  {/* Facility Monthly KPI Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1 border-t-2 border-t-indigo-500">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">{t('reports.facilityMetrics.totalResidents')}</span>
                        <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                          <Users className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <h3 className="text-xl font-bold font-mono text-slate-900">
                        {facilityMonthly.activeResidents} <span className="text-xs text-slate-400 font-normal">/ {facilityMonthly.totalResidents}</span>
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono">{localizedMonthName}</p>
                    </div>

                    <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1 border-t-2 border-t-teal-500">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">{t('reports.facilityMetrics.facilityAvgSleep')}</span>
                        <div className="p-1.5 rounded-lg bg-teal-50 text-teal-600 border border-teal-100">
                          <Moon className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <h3 className="text-xl font-bold font-mono text-teal-700">
                        {formatDuration(facilityMonthly.averageSleepMinutes, 'minutes', t)}
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono">{t('reports.metrics.averageSleep')}</p>
                    </div>

                    <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1 border-t-2 border-t-amber-500">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">{t('reports.facilityMetrics.facilityAvgAwake')}</span>
                        <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
                          <Sun className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <h3 className="text-xl font-bold font-mono text-amber-700">
                        {formatDuration(facilityMonthly.averageAwakeMinutes, 'minutes', t)}
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono">{t('reports.metrics.averageAwake')}</p>
                    </div>

                    <div className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-1 border-t-2 border-t-sky-500">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">{t('reports.facilityMetrics.facilityAvgEfficiency')}</span>
                        <div className="p-1.5 rounded-lg bg-sky-50 text-sky-600 border border-sky-100">
                          <Compass className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <h3 className="text-xl font-bold font-mono text-sky-700">
                        {Math.round(facilityMonthly.averageEfficiencyPct || 0)}%
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono">{t('reports.metrics.avgEfficiency')}</p>
                    </div>
                  </div>

                  {/* Consolidated Monthly Resident Table */}
                  <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs font-mono uppercase tracking-wider">
                          {t('reports.monthlySummary')} ({facilityMonthly.residents?.length || 0})
                        </h4>
                        <p className="text-[11px] text-slate-500 font-mono">{localizedMonthName} {facilityMonthly.year}</p>
                      </div>

                      <div className="flex items-center space-x-2">
                        {/* Search in table */}
                        <div className="relative w-full sm:w-60">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder={t('reports.searchFacilityTable')}
                            value={tableSearch}
                            onChange={(e) => setTableSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                          />
                        </div>

                        {/* Export Facility Monthly */}
                        <button
                          onClick={() => exportFacilityMonthlyReport(facilityMonthly)}
                          className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-xs font-bold rounded-xl transition-all shadow-xs flex-shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{t('reports.downloadFacilityMonthly')}</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs font-sans">
                        <thead className="bg-slate-50/80 border-b border-slate-200/80 font-mono text-[10px] text-slate-500 uppercase tracking-wider">
                          <tr>
                            <th className="py-3 px-4">{t('residents.table.resident')}</th>
                            <th className="py-3 px-4">{t('residents.table.roomBed')}</th>
                            <th className="py-3 px-4">{t('reports.metrics.trend')}</th>
                            <th className="py-3 px-4">{t('reports.metrics.averageSleep')}</th>
                            <th className="py-3 px-4">{t('reports.metrics.averageAwake')}</th>
                            <th className="py-3 px-4">{t('reports.metrics.peakSleep')} / {t('reports.metrics.shortestSleep')}</th>
                            <th className="py-3 px-4">{t('reports.metrics.avgEfficiency')}</th>
                            <th className="py-3 px-4">{t('common.status')}</th>
                            <th className="py-3 px-4 text-right">{t('common.export')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono">
                          {filteredFacilityMonthlyResidents.length === 0 ? (
                            <tr>
                              <td colSpan="9" className="py-8 text-center text-slate-400 text-xs">
                                {t('reports.noReportsDesc')}
                              </td>
                            </tr>
                          ) : (
                            filteredFacilityMonthlyResidents.map((res) => {
                              const hasData = res.daysWithSleepData > 0;
                              const isImproving = res.trend === 'IMPROVING';
                              const isDeclining = res.trend === 'DECLINING';
                              return (
                                <tr key={res.personId} className="hover:bg-slate-50/80 transition">
                                  <td className="py-3 px-4">
                                    <div className="font-bold text-slate-900 font-sans">{res.personName || 'Resident'}</div>
                                    <span className="text-[10px] text-slate-400">{res.personId}</span>
                                  </td>
                                  <td className="py-3 px-4 text-slate-600">
                                    {t('dashboard.room')} {res.room || 'N/A'} • {t('dashboard.bed')} {res.bed || 'N/A'}
                                  </td>
                                  <td className="py-3 px-4 font-bold text-slate-900">
                                    {res.daysWithSleepData}
                                  </td>
                                  <td className="py-3 px-4 font-bold text-teal-700">
                                    {hasData ? formatDuration(res.averageSleepMinutes, 'minutes', t) : <span className="text-slate-400 font-normal">--</span>}
                                  </td>
                                  <td className="py-3 px-4 font-bold text-amber-700">
                                    {hasData ? formatDuration(res.averageAwakeMinutes, 'minutes', t) : <span className="text-slate-400 font-normal">--</span>}
                                  </td>
                                  <td className="py-3 px-4 text-slate-600 text-[11px]">
                                    {hasData ? (
                                      <span>{formatDuration(res.maximumSleepMinutes, 'minutes', t)} / {formatDuration(res.minimumSleepMinutes, 'minutes', t)}</span>
                                    ) : '--'}
                                  </td>
                                  <td className="py-3 px-4">
                                    {hasData ? (
                                      <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                                        {Math.round(res.averageEfficiencyPct || 0)}%
                                      </span>
                                    ) : '--'}
                                  </td>
                                  <td className="py-3 px-4">
                                    {hasData ? (
                                      <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                        isImproving
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : isDeclining
                                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                                          : 'bg-blue-50 text-blue-700 border-blue-200'
                                      }`}>
                                        {isImproving && <TrendingUp className="w-2.5 h-2.5" />}
                                        {isDeclining && <TrendingDown className="w-2.5 h-2.5" />}
                                        <span>
                                          {isImproving
                                            ? t('reports.trends.improving')
                                            : isDeclining
                                            ? t('reports.trends.declining')
                                            : t('reports.trends.stable')}
                                        </span>
                                      </span>
                                    ) : (
                                      <span className="text-slate-400">--</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <button
                                      onClick={() => exportIndividualMonthlyReport(
                                        { name: res.personName, room: res.room, bed: res.bed },
                                        { monthName: localizedMonthName, year: facilityMonthly.year, ...res },
                                        []
                                      )}
                                      title="Download Resident Monthly CSV"
                                      className="p-1.5 hover:bg-blue-50 text-slate-400 hover:text-blue-600 rounded-lg transition inline-flex items-center justify-center"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState
                  title={t('reports.noReports')}
                  description={t('reports.noReportsDesc')}
                />
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Reports;

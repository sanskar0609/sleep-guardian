import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
import { 
  FileText, 
  Calendar, 
  User, 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  TrendingUp, 
  AlertCircle,
  BarChart2
} from 'lucide-react';

const Reports = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Selector lists
  const [residents, setResidents] = useState([]);
  const [selectedPersonId, setSelectedPersonId] = useState('');

  // Tabs: 'daily' or 'monthly'
  const [activeTab, setActiveTab] = useState('daily');

  // Daily Reports State
  const [dailyReports, setDailyReports] = useState([]);
  const [generateDate, setGenerateDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  });
  const [generatingReport, setGeneratingReport] = useState(false);
  const [genSuccessMsg, setGenSuccessMsg] = useState('');
  const [genErrorMsg, setGenErrorMsg] = useState('');

  // Monthly Report State
  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(8); // 1-indexed (8 = August)
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [loadingMonthly, setLoadingMonthly] = useState(false);

  // Fetch all accessible residents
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
        setError('Failed to load residents for selection.');
        setLoading(false);
      }
    };
    fetchResidents();
  }, []);

  // Fetch daily and monthly reports for selected resident
  const fetchReportsData = useCallback(async () => {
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
      console.error('Error fetching reports:', err);
      setError('Failed to load sleep reports.');
    } finally {
      setLoading(false);
    }
  }, [selectedPersonId, selectedYear, selectedMonth]);

  useEffect(() => {
    if (selectedPersonId) {
      fetchReportsData();
    }
  }, [selectedPersonId, fetchReportsData]);

  // Fetch monthly report when month/year changes
  useEffect(() => {
    if (!selectedPersonId) return;
    const fetchMonthly = async () => {
      setLoadingMonthly(true);
      try {
        const res = await reportApi.getMonthlyReport(selectedPersonId, selectedYear, selectedMonth);
        setMonthlyReport(res.data || null);
      } catch (err) {
        console.error('Error fetching monthly report:', err);
        setMonthlyReport(null);
      } finally {
        setLoadingMonthly(false);
      }
    };
    fetchMonthly();
  }, [selectedPersonId, selectedYear, selectedMonth]);

  // Handle daily report generation
  const handleGenerateReport = async (e) => {
    e.preventDefault();
    if (!selectedPersonId || !generateDate) return;
    
    setGeneratingReport(true);
    setGenSuccessMsg('');
    setGenErrorMsg('');

    try {
      await reportApi.generateDailyReport(selectedPersonId, generateDate);
      setGenSuccessMsg(`Successfully generated daily report for ${generateDate}!`);
      const dailyRes = await reportApi.getDailyReports(selectedPersonId);
      setDailyReports(dailyRes.data || []);
    } catch (err) {
      console.error('Error generating report:', err);
      setGenErrorMsg(err.response?.data?.message || 'Failed to generate report. Make sure sleep sessions exist.');
    } finally {
      setGeneratingReport(false);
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

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  if (loading && residents.length === 0) {
    return <Loading fullPage />;
  }

  if (error && residents.length === 0) {
    return <ErrorMessage message={error} onRetry={fetchReportsData} />;
  }

  if (residents.length === 0) {
    return (
      <EmptyState 
        title="No Residents Available" 
        description="Daily and monthly sleep reports are only available for registered residents. Add a resident first."
      />
    );
  }

  return (
    <div className="space-y-6 font-sans">
      <PageHeader 
        category="ANALYTICS & LONGITUDINAL LOGS"
        title="Sleep Analytics & Reports" 
        description="Audit sleep durations, movement interruptions, and longitudinal trends across all registered residents."
      />

      {/* Selector Bar */}
      <div className="bg-white border border-neutral-200 p-4 rounded-2xl shadow-2xs flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center flex-shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] text-neutral-400 font-mono font-bold uppercase tracking-wider block">Resident</span>
            <select
              value={selectedPersonId}
              onChange={(e) => setSelectedPersonId(e.target.value)}
              className="font-bold text-neutral-900 border-none p-0 bg-transparent focus:ring-0 focus:outline-none cursor-pointer text-xs"
            >
              {residents.map(r => (
                <option key={r.id} value={r.id}>
                  {r.name} (Room {r.room})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tab Buttons */}
        <div className="bg-neutral-100 p-1 rounded-xl border border-neutral-200/60 flex space-x-1">
          <button
            onClick={() => setActiveTab('daily')}
            className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-lg transition ${
              activeTab === 'daily'
                ? 'bg-black text-white shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Daily Reports
          </button>
          <button
            onClick={() => setActiveTab('monthly')}
            className={`px-3.5 py-1.5 text-xs font-mono font-bold rounded-lg transition ${
              activeTab === 'monthly'
                ? 'bg-black text-white shadow-2xs'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Monthly Summary
          </button>
        </div>
      </div>

      {/* Tabs panels */}
      {activeTab === 'daily' ? (
        <div className="space-y-6">
          {/* Generation form */}
          <div className="bg-white border border-neutral-200 p-5 rounded-2xl shadow-2xs space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-neutral-100">
              <FileText className="w-4 h-4 text-neutral-900" />
              <h3 className="font-bold text-neutral-900 text-xs uppercase tracking-wider font-mono">Generate Daily Sleep Report</h3>
            </div>
            
            <form onSubmit={handleGenerateReport} className="flex flex-col sm:flex-row items-end gap-3 max-w-lg">
              <div className="flex-1 space-y-1 w-full">
                <label className="text-[11px] font-mono font-bold text-neutral-500 uppercase tracking-wide">Target Date</label>
                <input
                  type="date"
                  required
                  value={generateDate}
                  onChange={(e) => setGenerateDate(e.target.value)}
                  className="block w-full px-3.5 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:border-black transition font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={generatingReport}
                className="flex items-center justify-center space-x-1.5 px-5 py-2 bg-black hover:bg-neutral-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition shadow-2xs disabled:opacity-50 w-full sm:w-auto"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>{generatingReport ? 'Generating...' : 'Generate Report'}</span>
              </button>
            </form>

            {/* Banner feedbacks */}
            {genSuccessMsg && (
              <div className="p-3 bg-neutral-100 border border-neutral-300 rounded-xl text-neutral-900 text-xs font-medium">
                {genSuccessMsg}
              </div>
            )}
            {genErrorMsg && (
              <div className="p-3 bg-neutral-100 border border-neutral-300 rounded-xl text-neutral-900 text-xs font-medium flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-neutral-900" />
                <span>{genErrorMsg}</span>
              </div>
            )}
          </div>

          {/* Daily reports list */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-bold text-neutral-400 uppercase tracking-wider">Historical Daily Reports</h3>
              <span className="font-mono text-[10px] text-neutral-400">{dailyReports.length} ENTRIES</span>
            </div>
            {dailyReports.length === 0 ? (
              <EmptyState 
                title="No Reports Generated" 
                description="Use the generator above to run reports for days that have completed sleep sessions."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {[...dailyReports]
                  .sort((a, b) => new Date(b.date) - new Date(a.date))
                  .map((rep) => (
                    <DailyReportCard key={rep.id} report={rep} />
                  ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Monthly Month/Year navigation bar */}
          <div className="bg-white border border-neutral-200 px-5 py-3.5 rounded-2xl shadow-2xs flex items-center justify-between">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-lg transition"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4 text-neutral-700" />
            </button>
            <h3 className="font-bold text-neutral-900 text-sm font-mono tracking-wide">
              {monthNames[selectedMonth - 1].toUpperCase()} {selectedYear}
            </h3>
            <button
              onClick={handleNextMonth}
              disabled={selectedYear === 2026 && selectedMonth === 8}
              className="p-1.5 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 rounded-lg transition disabled:opacity-30 disabled:hover:bg-neutral-50"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4 text-neutral-700" />
            </button>
          </div>

          {loadingMonthly ? (
            <div className="p-12 bg-white rounded-2xl border border-neutral-200 shadow-2xs flex items-center justify-center">
              <Loading size="md" />
            </div>
          ) : monthlyReport && monthlyReport.daysWithSleepData > 0 ? (
            <div className="space-y-6">
              {/* Monthly stats card summaries */}
              <MonthlyReportCard report={monthlyReport} />

              {/* Monthly Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Sleep durations chart */}
                <div className="bg-white border border-neutral-200 p-5 rounded-2xl shadow-2xs space-y-4">
                  <div className="flex items-center space-x-2 pb-2 border-b border-neutral-100">
                    <Calendar className="w-4 h-4 text-neutral-900" />
                    <h4 className="font-bold text-neutral-900 text-xs font-mono uppercase tracking-wider">Sleep Duration (Hours / Day)</h4>
                  </div>
                  <SleepDurationChart 
                    dailyReports={currentMonthDailyReports} 
                    year={selectedYear} 
                    month={selectedMonth} 
                  />
                </div>

                {/* Sleep efficiency chart */}
                <div className="bg-white border border-neutral-200 p-5 rounded-2xl shadow-2xs space-y-4">
                  <div className="flex items-center space-x-2 pb-2 border-b border-neutral-100">
                    <BarChart2 className="w-4 h-4 text-neutral-900" />
                    <h4 className="font-bold text-neutral-900 text-xs font-mono uppercase tracking-wider">Sleep Efficiency Trend (%)</h4>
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
              title="No Monthly Summary"
              description={`There are no generated daily sleep reports for ${monthNames[selectedMonth - 1]} ${selectedYear}. Make sure to generate daily sleep reports first.`}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default Reports;

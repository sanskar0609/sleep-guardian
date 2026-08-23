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
  AlertCircle 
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
    // Default to yesterday
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  });
  const [generatingReport, setGeneratingReport] = useState(false);
  const [genSuccessMsg, setGenSuccessMsg] = useState('');
  const [genErrorMsg, setGenErrorMsg] = useState('');

  // Monthly Report State
  const currentDate = new Date(2026, 7); // Set to August 2026 based on mock/seed timeline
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
      // Fetch all daily reports
      const dailyRes = await reportApi.getDailyReports(selectedPersonId);
      setDailyReports(dailyRes.data || []);
      
      // Fetch monthly report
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
      // Refresh report list
      const dailyRes = await reportApi.getDailyReports(selectedPersonId);
      setDailyReports(dailyRes.data || []);
    } catch (err) {
      console.error('Error generating report:', err);
      setGenErrorMsg(err.response?.data?.message || 'Failed to generate report. Make sure sleep sessions exist.');
    } finally {
      setGeneratingReport(false);
    }
  };

  // Month navigation
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    // Prevent selecting future months (Today is Aug 2026)
    const nextMonthVal = selectedMonth === 12 ? 1 : selectedMonth + 1;
    const nextYearVal = selectedMonth === 12 ? selectedYear + 1 : selectedYear;

    if (nextYearVal > 2026 || (nextYearVal === 2026 && nextMonthVal > 8)) {
      return; // Do not allow selecting future months
    }

    setSelectedMonth(nextMonthVal);
    setSelectedYear(nextYearVal);
  };

  // Filter daily reports for current active month in monthly view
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
        description="Daily/monthly sleep reports are only available for registered residents. Add a resident first."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Selector Bar */}
      <div className="bg-white border border-gray-100 p-5 rounded-3xl shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <div className="p-2 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-600">
            <User className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">Resident</span>
            <select
              value={selectedPersonId}
              onChange={(e) => setSelectedPersonId(e.target.value)}
              className="font-bold text-gray-900 border-none p-0 bg-transparent focus:ring-0 focus:outline-none cursor-pointer text-sm font-sans"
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
        <div className="bg-slate-100/80 border border-slate-200/50 p-1 rounded-2xl flex space-x-1 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('daily')}
            className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-bold rounded-xl transition-all duration-200 ${
              activeTab === 'daily'
                ? 'bg-white text-indigo-600 shadow-sm border border-gray-100'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Daily Reports
          </button>
          <button
            onClick={() => setActiveTab('monthly')}
            className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-bold rounded-xl transition-all duration-200 ${
              activeTab === 'monthly'
                ? 'bg-white text-indigo-600 shadow-sm border border-gray-100'
                : 'text-gray-500 hover:text-gray-800'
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
          <div className="bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center space-x-2 pb-3 border-b border-gray-50">
              <FileText className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-gray-900 text-base">Generate Sleep Report</h3>
            </div>
            
            <form onSubmit={handleGenerateReport} className="flex flex-col sm:flex-row items-end gap-4 max-w-lg">
              <div className="flex-1 space-y-1.5 w-full">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Target Date</label>
                <input
                  type="date"
                  required
                  value={generateDate}
                  onChange={(e) => setGenerateDate(e.target.value)}
                  className="block w-full px-3.5 py-2 bg-slate-50 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-sans"
                />
              </div>
              <button
                type="submit"
                disabled={generatingReport}
                className="flex items-center justify-center space-x-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-sm transition-colors shadow-sm disabled:opacity-60 w-full sm:w-auto"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>{generatingReport ? 'Generating...' : 'Generate'}</span>
              </button>
            </form>

            {/* Banner feedbacks */}
            {genSuccessMsg && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-700 text-xs font-semibold">
                {genSuccessMsg}
              </div>
            )}
            {genErrorMsg && (
              <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-xl text-rose-700 text-xs font-semibold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4" />
                <span>{genErrorMsg}</span>
              </div>
            )}
          </div>

          {/* Daily reports list */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900">Sleep Records Log</h3>
            {dailyReports.length === 0 ? (
              <EmptyState 
                title="No Reports Generated" 
                description="Use the generator above to run reports for days that have completed sleep sessions."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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
          <div className="bg-white border border-gray-100 px-6 py-4.5 rounded-3xl shadow-sm flex items-center justify-between">
            <button
              onClick={handlePrevMonth}
              className="p-2 bg-slate-50 hover:bg-slate-100 border border-gray-100 rounded-xl transition-all"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            </button>
            <h3 className="font-extrabold text-gray-900 text-base md:text-lg">
              {monthNames[selectedMonth - 1]} {selectedYear}
            </h3>
            <button
              onClick={handleNextMonth}
              disabled={selectedYear === 2026 && selectedMonth === 8}
              className="p-2 bg-slate-50 hover:bg-slate-100 border border-gray-100 rounded-xl transition-all disabled:opacity-40 disabled:hover:bg-slate-50"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          {loadingMonthly ? (
            <div className="p-12 bg-white rounded-3xl border border-gray-100 shadow-sm flex items-center justify-center">
              <Loading size="md" />
            </div>
          ) : monthlyReport && monthlyReport.daysWithSleepData > 0 ? (
            <div className="space-y-6">
              {/* Monthly stats card summaries */}
              <MonthlyReportCard report={monthlyReport} />

              {/* Monthly Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Sleep durations chart */}
                <div className="bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-4">
                  <div className="flex items-center space-x-2 pb-2 border-b border-gray-50">
                    <Calendar className="w-5 h-5 text-indigo-600" />
                    <h4 className="font-bold text-gray-950 text-base">Sleep Duration (Hours/Day)</h4>
                  </div>
                  <SleepDurationChart 
                    dailyReports={currentMonthDailyReports} 
                    year={selectedYear} 
                    month={selectedMonth} 
                  />
                </div>

                {/* Sleep efficiency chart */}
                <div className="bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-4">
                  <div className="flex items-center space-x-2 pb-2 border-b border-gray-50">
                    <Compass className="w-5 h-5 text-emerald-600" />
                    <h4 className="font-bold text-gray-950 text-base">Sleep Efficiency Trend (%)</h4>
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

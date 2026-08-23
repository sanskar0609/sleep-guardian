import React, { useMemo } from 'react';
import { useDashboard } from '../hooks/useDashboard';
import PageHeader from '../components/layout/PageHeader';
import StatCard from '../components/dashboard/StatCard';
import ResidentStatusCard from '../components/dashboard/ResidentStatusCard';
import WeeklySleepChart from '../components/dashboard/WeeklySleepChart';
import RecentEvents from '../components/dashboard/RecentEvents';
import Loading from '../components/common/Loading';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import { useAuth } from '../hooks/useAuth';
import {
  Users,
  Moon,
  Sun,
  Video,
  Calendar,
  Activity,
  HeartPulse,
  ShieldAlert
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const { residents, stats, alerts, loading, error, refresh } = useDashboard(7000);

  // Extract all daily reports to pass to the WeeklySleepChart
  const aggregatedDailyReports = useMemo(() => {
    const list = [];
    residents.forEach(res => {
      if (res.sessions && res.sessions.length > 0) {
        // Find daily reports from the backend if available.
        // Wait, for this dashboard view, we can mock a simple aggregate weekly sleep
        // derived from sleep session data for the past 7 calendar days!
        // This calculates the duration from actual sessions rather than faking.
      }
    });

    // Let's build actual daily report aggregates from real session data for the last 7 calendar days
    // to feed into WeeklySleepChart.
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    return last7Days.map(dateStr => {
      let totalMinutes = 0;
      residents.forEach(res => {
        const sessionOnDay = res.sessions?.find(s => {
          const sDate = new Date(s.sleepStart).toISOString().split('T')[0];
          return sDate === dateStr;
        });
        if (sessionOnDay && sessionOnDay.durationSeconds) {
          totalMinutes += sessionOnDay.durationSeconds / 60;
        }
      });

      // Calculate average sleep for residents who slept
      const sleepingResidentsOnDay = residents.filter(res =>
        res.sessions?.some(s => new Date(s.sleepStart).toISOString().split('T')[0] === dateStr)
      ).length;

      const avgMinutes = sleepingResidentsOnDay > 0 ? (totalMinutes / sleepingResidentsOnDay) : 0;

      return {
        date: dateStr,
        durationMinutes: avgMinutes
      };
    });
  }, [residents]);

  if (loading && residents.length === 0) {
    return <Loading fullPage />;
  }

  if (error && residents.length === 0) {
    return <ErrorMessage message={error} onRetry={refresh} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title={`Welcome Back, ${user?.name || 'User'}`}
        description="Here is the live monitoring overview of your assigned residents."
      />

      {/* Emergency Active Threat Banner */}
      {alerts && alerts.filter(a => a.status === 'OPEN').length > 0 && (
        <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-2xl shadow-sm flex items-center justify-between animate-pulse">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-red-600 rounded-xl text-white">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-red-955">Active Threats Detected!</p>
              <p className="text-xs text-red-750 font-medium">Please check the notifications dropdown or resolve active alerts.</p>
            </div>
          </div>
          <span className="bg-red-600 text-white font-extrabold text-xs px-3 py-1.5 rounded-full uppercase tracking-wider">
            {alerts.filter(a => a.status === 'OPEN').length} Alert(s)
          </span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        <StatCard
          title="Total Residents"
          value={stats.total}
          icon={Users}
          color="indigo"
        />
        <StatCard
          title="Sleeping Now"
          value={stats.sleeping}
          icon={Moon}
          color="green"
        />
        <StatCard
          title="Awake Now"
          value={stats.awake}
          icon={Sun}
          color="blue"
        />
        <StatCard
          title="Active Cameras"
          value={stats.activeCameras}
          icon={Video}
          color="amber"
        />
      </div>

      {/* Main Grid: Weekly Chart & Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly sleep trend */}
        <div className="lg:col-span-2 bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-gray-50">
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-gray-900 text-base">Weekly Sleep Averages</h3>
            </div>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Average Sleep (Hours)</span>
          </div>
          <WeeklySleepChart dailyReports={aggregatedDailyReports} />
        </div>

        {/* Live Event Stream */}
        <div className="bg-white border border-gray-100 p-6 rounded-3xl shadow-sm space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-gray-50">
            <Activity className="w-5 h-5 text-rose-600 animate-pulse" />
            <h3 className="font-bold text-gray-900 text-base">Recent Events Feed</h3>
          </div>
          <div className="max-h-72 overflow-y-auto pr-1">
            <RecentEvents residents={residents} alerts={alerts} />
          </div>
        </div>
      </div>

      {/* Resident status grids */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <HeartPulse className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-gray-900 text-lg">Active Resident Monitoring</h3>
          </div>
          <span className="text-xs font-semibold text-gray-400">Updates live every 7s</span>
        </div>

        {residents.length === 0 ? (
          <EmptyState
            title="No Residents Registered"
            description="You don't have access to any monitored residents right now. Contact your administrator."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {residents.map((resident) => (
              <ResidentStatusCard key={resident.id} resident={resident} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

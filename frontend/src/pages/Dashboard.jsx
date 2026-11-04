import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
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
  ShieldAlert,
  Sparkles
} from 'lucide-react';

const Dashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { residents, stats, alerts, loading, error, refresh } = useDashboard(7000);

  // Extract all daily reports to pass to the WeeklySleepChart
  const aggregatedDailyReports = useMemo(() => {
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

  const activeAlertCount = alerts ? alerts.filter(a => a.status === 'OPEN').length : 0;

  return (
    <div className="space-y-8 font-sans">
      {/* Page Header with colorful SaaS telemetry pills */}
      <PageHeader
        category={t('dashboard.category')}
        title={t('dashboard.title')}
        description={t('dashboard.subtitle')}
      >
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-3.5 py-1.5 rounded-xl shadow-2xs">
            {t('dashboard.residentsCount', { count: stats.total })}
          </span>
          <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3.5 py-1.5 rounded-xl shadow-2xs flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{t('dashboard.liveCamCount', { count: stats.activeCameras })}</span>
          </span>
        </div>
      </PageHeader>

      {/* Emergency Active Threat Banner - Modern Rose Warning Card */}
      {activeAlertCount > 0 && (
        <div className="bg-gradient-to-r from-rose-50 via-rose-50/70 to-amber-50/40 border border-rose-200 p-4.5 rounded-2xl shadow-xs flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center relative shadow-sm shadow-rose-500/25">
              <ShieldAlert className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-400 ring-2 ring-white animate-ping"></span>
            </div>
            <div>
              <p className="text-xs font-bold text-rose-950 uppercase tracking-wider">{t('dashboard.activeThreats')}</p>
              <p className="text-xs text-rose-700 font-medium mt-0.5">{t('dashboard.activeThreatsDesc')}</p>
            </div>
          </div>
          <span className="bg-rose-600 text-white font-mono font-bold text-xs px-3.5 py-1.5 rounded-full uppercase tracking-wider shadow-xs">
            {t('dashboard.alertsActive', { count: activeAlertCount })}
          </span>
        </div>
      )}

      {/* Stats Cards - Colorful Modern Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        <StatCard
          title={t('dashboard.totalResidents')}
          value={stats.total}
          icon={Users}
          color="indigo"
        />
        <StatCard
          title={t('dashboard.sleepingNow')}
          value={stats.sleeping}
          icon={Moon}
          color="teal"
        />
        <StatCard
          title={t('dashboard.awakeNow')}
          value={stats.awake}
          icon={Sun}
          color="amber"
        />
        <StatCard
          title={t('dashboard.activeCameras')}
          value={stats.activeCameras}
          icon={Video}
          color="emerald"
        />
      </div>

      {/* Main Grid: Weekly Chart & Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly sleep trend */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs space-y-4 hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
            <div className="flex items-center space-x-2.5">
              <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg border border-blue-100">
                <Calendar className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-slate-900 text-sm tracking-tight">{t('dashboard.weeklySleepAverages')}</h3>
            </div>
            <span className="text-[10px] text-slate-400 font-mono font-bold uppercase tracking-wider">
              {t('dashboard.avgSleepHoursDay')}
            </span>
          </div>
          <WeeklySleepChart dailyReports={aggregatedDailyReports} />
        </div>

        {/* Live Event Stream */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs space-y-4 hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
            <div className="flex items-center space-x-2.5">
              <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg border border-indigo-100">
                <Activity className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-slate-900 text-sm tracking-tight">{t('dashboard.recentEventsFeed')}</h3>
            </div>
            <span className="text-[10px] text-blue-600 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md font-mono font-bold uppercase tracking-wider">
              {t('dashboard.liveDispatch')}
            </span>
          </div>
          <div className="max-h-72 overflow-y-auto pr-1">
            <RecentEvents residents={residents} alerts={alerts} />
          </div>
        </div>
      </div>

      {/* Resident status grids */}
      <div className="space-y-4 pt-2">
        <div className="flex items-end justify-between pb-3 border-b border-slate-200/80">
          <div>
            <div className="mb-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-teal-700 border border-teal-100">
                {t('landing.bedCareSuite')}
              </span>
            </div>
            <h3 className="font-extrabold text-slate-900 text-xl tracking-tight">{t('dashboard.activeResidentMonitoring')}</h3>
          </div>
          <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-lg">
            {t('dashboard.activeRooms', { count: residents.length })}
          </span>
        </div>

        {residents.length === 0 ? (
          <EmptyState
            title={t('dashboard.noResidentsRegistered')}
            description={t('dashboard.noResidentsDesc')}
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

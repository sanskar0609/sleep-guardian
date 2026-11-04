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
  ShieldAlert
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

  return (
    <div className="space-y-8 font-sans">
      {/* Header */}
      <PageHeader
        category={t('dashboard.category')}
        title={t('dashboard.title')}
        description={t('dashboard.subtitle')}
      >
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-neutral-500 bg-white border border-neutral-200 px-3 py-1.5 rounded-xl shadow-2xs">
            {t('dashboard.residentsCount', { count: stats.total })}
          </span>
          <span className="font-mono text-xs font-bold text-neutral-900 bg-neutral-100 border border-neutral-200 px-3 py-1.5 rounded-xl shadow-2xs flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{t('dashboard.liveCamCount', { count: stats.activeCameras })}</span>
          </span>
        </div>
      </PageHeader>

      {/* Emergency Active Threat Banner */}
      {alerts && alerts.filter(a => a.status === 'OPEN').length > 0 && (
        <div className="bg-white border border-neutral-300 p-4 rounded-2xl shadow-xs flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white flex items-center justify-center relative">
              <ShieldAlert className="w-4.5 h-4.5" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-600 ring-2 ring-white animate-ping"></span>
            </div>
            <div>
              <p className="text-xs font-bold text-neutral-950 uppercase tracking-wider">{t('dashboard.activeThreats')}</p>
              <p className="text-xs text-neutral-500 font-normal mt-0.5">{t('dashboard.activeThreatsDesc')}</p>
            </div>
          </div>
          <span className="bg-neutral-900 text-white font-mono font-bold text-[10px] px-3 py-1.5 rounded-full uppercase tracking-wider">
            {t('dashboard.alertsActive', { count: alerts.filter(a => a.status === 'OPEN').length })}
          </span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        <StatCard
          title={t('dashboard.totalResidents')}
          value={stats.total}
          icon={Users}
        />
        <StatCard
          title={t('dashboard.sleepingNow')}
          value={stats.sleeping}
          icon={Moon}
        />
        <StatCard
          title={t('dashboard.awakeNow')}
          value={stats.awake}
          icon={Sun}
        />
        <StatCard
          title={t('dashboard.activeCameras')}
          value={stats.activeCameras}
          icon={Video}
        />
      </div>

      {/* Main Grid: Weekly Chart & Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly sleep trend */}
        <div className="lg:col-span-2 bg-white border border-neutral-200 p-6 rounded-2xl shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-neutral-800" />
              <h3 className="font-bold text-neutral-950 text-sm tracking-tight">{t('dashboard.weeklySleepAverages')}</h3>
            </div>
            <span className="text-[10px] text-neutral-400 font-mono font-bold uppercase tracking-wider">
              {t('dashboard.avgSleepHoursDay')}
            </span>
          </div>
          <WeeklySleepChart dailyReports={aggregatedDailyReports} />
        </div>

        {/* Live Event Stream */}
        <div className="bg-white border border-neutral-200 p-6 rounded-2xl shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-neutral-800" />
              <h3 className="font-bold text-neutral-950 text-sm tracking-tight">{t('dashboard.recentEventsFeed')}</h3>
            </div>
            <span className="text-[10px] text-neutral-400 font-mono font-bold uppercase tracking-wider">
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
        <div className="flex items-end justify-between pb-3 border-b border-neutral-200">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-0.5">
              {t('landing.bedCareSuite').toUpperCase()}
            </p>
            <h3 className="font-extrabold text-neutral-950 text-xl tracking-tight">{t('dashboard.activeResidentMonitoring')}</h3>
          </div>
          <span className="text-xs font-mono font-semibold text-neutral-400">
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

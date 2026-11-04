import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Moon, Sun, Activity, RefreshCw, ShieldAlert, AlertOctagon, Volume2 } from 'lucide-react';
import { formatDateTime } from '../../utils/formatDate';

const RecentEvents = ({ residents = [], alerts = [] }) => {
  const { t } = useTranslation();

  // Aggregate recent events from all residents and alerts
  const events = useMemo(() => {
    const list = [];

    // 1. Gather sleep sessions events
    residents.forEach(res => {
      res.sessions.forEach(sess => {
        if (sess.sleepStart) {
          list.push({
            id: `${sess.id}-start`,
            residentName: res.name,
            room: res.room,
            bed: res.bed,
            type: 'SLEEP_START',
            message: `${res.name} — ${t('common.statuses.sleeping')}`,
            timestamp: sess.sleepStart
          });
        }
        if (sess.status === 'COMPLETED' && sess.wakeTime) {
          list.push({
            id: `${sess.id}-wake`,
            residentName: res.name,
            room: res.room,
            bed: res.bed,
            type: 'WAKE_UP',
            message: `${res.name} — ${t('common.statuses.awake')}`,
            timestamp: sess.wakeTime
          });
        }
      });
    });

    // 2. Gather threat alerts
    alerts.forEach(alert => {
      let room = 'N/A';
      if (alert.message && alert.message.includes('room')) {
        const parts = alert.message.split('room');
        if (parts.length > 1) {
          room = parts[1].trim().split(' ')[0];
        }
      }

      const resName = alert.personId
        ? (residents.find(r => r.id === alert.personId || r.aiPersonId === alert.personId)?.name || 'Resident')
        : 'Resident';

      list.push({
        id: alert.id,
        residentName: resName,
        room: room,
        bed: 'N/A',
        type: alert.type,
        message: alert.message,
        timestamp: alert.createdAt
      });
    });

    // Sort by timestamp descending and take the 10 most recent
    return list
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10);
  }, [residents, alerts, t]);

  const getIcon = (type) => {
    const uppercaseType = type?.toUpperCase() || '';
    if (uppercaseType === 'SLEEP_START') {
      return {
        icon: Moon,
        bg: 'bg-teal-50 border-teal-200/90',
        text: 'text-teal-600'
      };
    }
    if (uppercaseType === 'WAKE_UP') {
      return {
        icon: Sun,
        bg: 'bg-amber-50 border-amber-200/90',
        text: 'text-amber-600'
      };
    }
    if (uppercaseType.includes('FALL')) {
      return {
        icon: ShieldAlert,
        bg: 'bg-purple-50 border-purple-200/90',
        text: 'text-purple-600'
      };
    }
    if (uppercaseType.includes('FIGHT')) {
      return {
        icon: AlertOctagon,
        bg: 'bg-orange-50 border-orange-200/90',
        text: 'text-orange-600'
      };
    }
    if (uppercaseType.includes('SHOUT')) {
      return {
        icon: Volume2,
        bg: 'bg-sky-50 border-sky-200/90',
        text: 'text-sky-600'
      };
    }
    if (uppercaseType.includes('PISTOL') || uppercaseType.includes('KNIFE') || uppercaseType.includes('WEAPON')) {
      return {
        icon: ShieldAlert,
        bg: 'bg-rose-50 border-rose-200/90',
        text: 'text-rose-600'
      };
    }
    return {
      icon: Activity,
      bg: 'bg-blue-50 border-blue-200/90',
      text: 'text-blue-600'
    };
  };

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
        <RefreshCw className="w-5 h-5 text-slate-400 animate-spin mb-2" />
        <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">{t('dashboard.awaitingTelemetry')}</p>
        <p className="text-[11px] text-slate-400 mt-1 max-w-[200px]">
          {t('dashboard.awaitingTelemetryDesc')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 font-sans">
      <div className="flow-root">
        <ul className="-mb-6">
          {events.map((event, eventIdx) => {
            const config = getIcon(event.type);
            const Icon = config.icon;
            return (
              <li key={event.id}>
                <div className="relative pb-5">
                  {eventIdx !== events.length - 1 ? (
                    <span
                      className="absolute top-3 left-4 -ml-px h-full w-0.5 bg-slate-200"
                      aria-hidden="true"
                    />
                  ) : null}
                  <div className="relative flex space-x-3 items-start">
                    <div>
                      <span className={`h-8 w-8 rounded-xl border flex items-center justify-center shadow-2xs ${config.bg} ${config.text}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5 flex justify-between items-baseline gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-800 leading-snug">
                          {event.message}
                        </p>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {t('dashboard.room')} {event.room} {event.bed && event.bed !== 'N/A' ? `· ${t('dashboard.bed')} ${event.bed}` : ''}
                        </span>
                      </div>
                      <div className="text-right text-[10px] font-mono text-slate-400 whitespace-nowrap">
                        {formatDateTime(event.timestamp, t)}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

export default RecentEvents;

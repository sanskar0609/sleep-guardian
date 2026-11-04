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
        bg: 'bg-neutral-100 border-neutral-200',
        text: 'text-neutral-900'
      };
    }
    if (uppercaseType === 'WAKE_UP') {
      return {
        icon: Sun,
        bg: 'bg-neutral-100 border-neutral-200',
        text: 'text-neutral-700'
      };
    }
    if (uppercaseType.includes('FALL')) {
      return {
        icon: ShieldAlert,
        bg: 'bg-neutral-900 border-neutral-900',
        text: 'text-white'
      };
    }
    if (uppercaseType.includes('FIGHT')) {
      return {
        icon: AlertOctagon,
        bg: 'bg-neutral-900 border-neutral-900',
        text: 'text-white'
      };
    }
    if (uppercaseType.includes('SHOUT')) {
      return {
        icon: Volume2,
        bg: 'bg-neutral-200 border-neutral-300',
        text: 'text-neutral-900'
      };
    }
    return {
      icon: Activity,
      bg: 'bg-neutral-50 border-neutral-200',
      text: 'text-neutral-700'
    };
  };

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center border border-neutral-200 rounded-2xl bg-neutral-50/50">
        <RefreshCw className="w-5 h-5 text-neutral-400 animate-spin mb-2" />
        <p className="text-xs font-bold text-neutral-800 uppercase tracking-wider">{t('dashboard.awaitingTelemetry')}</p>
        <p className="text-[11px] text-neutral-400 mt-1 max-w-[200px]">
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
                      className="absolute top-3 left-4 -ml-px h-full w-0.5 bg-neutral-200"
                      aria-hidden="true"
                    />
                  ) : null}
                  <div className="relative flex space-x-3 items-start">
                    <div>
                      <span className={`h-8 w-8 rounded-lg border flex items-center justify-center ${config.bg} ${config.text}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="flex-1 min-w-0 pt-0.5 flex justify-between items-baseline gap-2">
                      <div>
                        <p className="text-xs font-bold text-neutral-900 leading-snug">
                          {event.message}
                        </p>
                        <span className="text-[10px] text-neutral-400 font-mono">
                          {t('dashboard.room')} {event.room} {event.bed && event.bed !== 'N/A' ? `· ${t('dashboard.bed')} ${event.bed}` : ''}
                        </span>
                      </div>
                      <div className="text-right text-[10px] font-mono text-neutral-400 whitespace-nowrap">
                        {formatDateTime(event.timestamp)}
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

import React, { useMemo } from 'react';
import { Moon, Sun, Activity, RefreshCw, ShieldAlert, AlertOctagon, Volume2 } from 'lucide-react';
import { formatDateTime } from '../../utils/formatDate';

const RecentEvents = ({ residents = [], alerts = [] }) => {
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
            message: `${res.name} started sleeping`,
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
            message: `${res.name} woke up`,
            timestamp: sess.wakeTime
          });
        }
      });
    });

    // 2. Gather threat alerts
    alerts.forEach(alert => {
      // Find room in the message or look up via residentName
      let room = 'N/A';
      if (alert.message.includes('room')) {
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
  }, [residents, alerts]);

  const getIcon = (type) => {
    switch (type?.toUpperCase()) {
      case 'SLEEP_START':
        return {
          icon: Moon,
          bg: 'bg-indigo-50 border-indigo-100',
          text: 'text-indigo-600'
        };
      case 'WAKE_UP':
        return {
          icon: Sun,
          bg: 'bg-sky-50 border-sky-100',
          text: 'text-sky-600'
        };
      case 'FALL':
        return {
          icon: ShieldAlert,
          bg: 'bg-red-50 border-red-200 animate-pulse',
          text: 'text-red-600'
        };
      case 'FIGHT':
        return {
          icon: AlertOctagon,
          bg: 'bg-rose-50 border-rose-200 animate-pulse',
          text: 'text-rose-600'
        };
      case 'SHOUT':
        return {
          icon: Volume2,
          bg: 'bg-amber-50 border-amber-200 animate-pulse',
          text: 'text-amber-600'
        };
      case 'MOVEMENT':
      default:
        return {
          icon: Activity,
          bg: 'bg-rose-50 border-rose-100',
          text: 'text-rose-600'
        };
    }
  };

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-4 text-center border border-dashed border-gray-100 rounded-2xl bg-slate-50/20">
        <RefreshCw className="w-8 h-8 text-gray-300 animate-spin mb-3" />
        <p className="text-sm font-semibold text-gray-900">Waiting for live events...</p>
        <p className="text-xs text-gray-400 mt-1 max-w-[200px]">
          Events will populate automatically when residents start or end sleep sessions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flow-root">
        <ul className="-mb-8">
          {events.map((event, eventIdx) => {
            const config = getIcon(event.type);
            const Icon = config.icon;
            return (
              <li key={event.id}>
                <div className="relative pb-6">
                  {eventIdx !== events.length - 1 ? (
                    <span
                      className="absolute top-4 left-5 -ml-px h-full w-0.5 bg-gray-100"
                      aria-hidden="true"
                    />
                  ) : null}
                  <div className="relative flex space-x-3.5">
                    <div>
                      <span className={`h-10 w-10 rounded-xl border flex items-center justify-center shadow-sm ${config.bg} ${config.text}`}>
                        <Icon className="w-5 h-5" />
                      </span>
                    </div>
                    <div className="flex-1 min-w-0 pt-1.5 flex justify-between space-x-4">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {event.message}
                        </p>
                        <span className="text-[10px] text-gray-500 font-bold tracking-wide uppercase">
                          Room {event.room} {event.bed && event.bed !== 'N/A' ? `• Bed ${event.bed}` : ''}
                        </span>
                      </div>
                      <div className="text-right text-xs font-semibold text-gray-500 whitespace-nowrap">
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

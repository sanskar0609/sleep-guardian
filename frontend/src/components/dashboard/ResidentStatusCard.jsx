import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Video, Eye, Sun, Moon, History } from 'lucide-react';
import SleepStatusBadge from './SleepStatusBadge';
import { formatDuration } from '../../utils/formatDuration';

const ResidentStatusCard = ({ resident }) => {
  const { t } = useTranslation();
  const {
    id,
    name,
    age,
    gender,
    room,
    bed,
    status,
    currentSleepDuration,
    lastSession,
    lastEvent
  } = resident;

  const awakeDurationSeconds = (status === 'AWAKE' && lastSession?.wakeTime)
    ? Math.max(0, Math.floor((new Date() - new Date(lastSession.wakeTime)) / 1000))
    : null;

  const localizedGender = gender ? t(`common.gender.${gender.toLowerCase()}`, gender) : '';

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl hover:border-blue-300 transition-all duration-200 overflow-hidden flex flex-col justify-between h-full shadow-xs hover:shadow-md group font-sans">
      {/* Visual Thumbnail Area */}
      <div className="bg-gradient-to-b from-slate-50 to-slate-100/70 aspect-[16/10] flex items-center justify-center relative border-b border-slate-200/80 p-4">
        <div className="w-12 h-12 rounded-2xl bg-white border border-blue-100 flex items-center justify-center text-blue-600 group-hover:scale-105 group-hover:bg-blue-50 transition-all duration-200 shadow-2xs">
          <Video className="w-5.5 h-5.5" />
        </div>

        {/* Room / Bed Monospace Tag */}
        <div className="absolute top-3 left-3">
          <span className="font-mono text-[10px] font-bold text-slate-700 bg-white/95 px-2.5 py-1 rounded-lg border border-slate-200/90 shadow-2xs">
            R-{room || '00'} · B-{bed || '0'}
          </span>
        </div>

        {/* Status Pill on Top Right */}
        <div className="absolute top-3 right-3">
          <SleepStatusBadge status={status} />
        </div>
      </div>

      {/* Card Info Body */}
      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-slate-900 text-sm tracking-tight truncate group-hover:text-blue-600 transition-colors">
            {name}
          </h3>
          <p className="text-[11px] text-slate-500 font-mono mt-0.5">
            {age} {t('common.units.years')} · {localizedGender} · {t('navbar.cam')} #{lastSession?.cameraId || '01'}
          </p>
        </div>

        {/* Dynamic Timing Boxes (Sleep & Awake) */}
        {status === 'SLEEPING' && currentSleepDuration !== null ? (
          <div className="flex items-center justify-between p-2.5 bg-teal-50 border border-teal-200/90 rounded-xl shadow-2xs">
            <div className="flex items-center space-x-1.5 text-teal-800 text-[11px] font-semibold">
              <Moon className="w-3.5 h-3.5 text-teal-600" />
              <span>{t('dashboard.activeSleep')}</span>
            </div>
            <span className="font-mono text-xs font-extrabold text-teal-900">
              {formatDuration(currentSleepDuration, 's', t)}
            </span>
          </div>
        ) : status === 'AWAKE' && awakeDurationSeconds !== null ? (
          <div className="flex items-center justify-between p-2.5 bg-amber-50 border border-amber-200/90 rounded-xl shadow-2xs">
            <div className="flex items-center space-x-1.5 text-amber-800 text-[11px] font-semibold">
              <Sun className="w-3.5 h-3.5 text-amber-600" />
              <span>{t('dashboard.activeAwake')}</span>
            </div>
            <span className="font-mono text-xs font-extrabold text-amber-900">
              {formatDuration(awakeDurationSeconds, 's', t)}
            </span>
          </div>
        ) : lastSession?.durationSeconds ? (
          <div className="flex items-center justify-between p-2.5 bg-blue-50/70 border border-blue-100 rounded-xl shadow-2xs">
            <div className="flex items-center space-x-1.5 text-blue-800 text-[11px] font-semibold">
              <History className="w-3.5 h-3.5 text-blue-600" />
              <span>{t('dashboard.lastSleep')}</span>
            </div>
            <span className="font-mono text-xs font-bold text-blue-900">
              {formatDuration(lastSession.durationSeconds, 's', t)}
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl">
            <span className="text-[11px] text-slate-500 font-medium">{t('dashboard.monitoringStatus')}</span>
            <span className="font-mono text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/80 uppercase">
              {t('common.statuses.awake')}
            </span>
          </div>
        )}

        {/* Action Row */}
        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="font-mono text-[10px] text-slate-400 truncate max-w-[130px]">
            {lastEvent || t('dashboard.noAlerts')}
          </span>
          <Link
            to={`/residents/${id}`}
            className="font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 group/btn transition-colors"
          >
            <span>{t('dashboard.profile')}</span>
            <Eye className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResidentStatusCard;

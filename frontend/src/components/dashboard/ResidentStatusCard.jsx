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
    <div className="bg-white border border-neutral-200 rounded-2xl hover:border-neutral-400 transition-colors overflow-hidden flex flex-col justify-between h-full shadow-xs group font-sans">
      {/* Visual Thumbnail Area */}
      <div className="bg-neutral-50 aspect-[16/10] flex items-center justify-center relative border-b border-neutral-100 p-4">
        <div className="w-12 h-12 rounded-full bg-white border border-neutral-200 flex items-center justify-center text-neutral-400 group-hover:scale-105 group-hover:text-neutral-800 transition-all shadow-2xs">
          <Video className="w-5 h-5" />
        </div>

        {/* Room / Bed Monospace Tag */}
        <div className="absolute top-3 left-3">
          <span className="font-mono text-[10px] font-bold text-neutral-500 bg-white/90 px-2 py-0.5 rounded-md border border-neutral-200">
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
          <h3 className="font-bold text-neutral-950 text-sm tracking-tight truncate">
            {name}
          </h3>
          <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
            {age} {t('common.units.years')} · {localizedGender} · {t('navbar.cam')} #{lastSession?.cameraId || '01'}
          </p>
        </div>

        {/* Dynamic Timing Boxes (Sleep & Awake) */}
        {status === 'SLEEPING' && currentSleepDuration !== null ? (
          <div className="flex items-center justify-between p-2.5 bg-neutral-900 text-white rounded-xl shadow-2xs">
            <div className="flex items-center space-x-1.5 text-neutral-300 text-[11px] font-semibold">
              <Moon className="w-3.5 h-3.5 text-neutral-200" />
              <span>{t('dashboard.activeSleep')}</span>
            </div>
            <span className="font-mono text-xs font-bold text-white">
              {formatDuration(currentSleepDuration, 's', t)}
            </span>
          </div>
        ) : status === 'AWAKE' && awakeDurationSeconds !== null ? (
          <div className="flex items-center justify-between p-2.5 bg-white border border-neutral-300 rounded-xl shadow-2xs">
            <div className="flex items-center space-x-1.5 text-neutral-700 text-[11px] font-semibold">
              <Sun className="w-3.5 h-3.5 text-amber-600" />
              <span>{t('dashboard.activeAwake')}</span>
            </div>
            <span className="font-mono text-xs font-bold text-neutral-900">
              {formatDuration(awakeDurationSeconds, 's', t)}
            </span>
          </div>
        ) : lastSession?.durationSeconds ? (
          <div className="flex items-center justify-between p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl">
            <div className="flex items-center space-x-1.5 text-neutral-500 text-[11px] font-medium">
              <History className="w-3.5 h-3.5" />
              <span>{t('dashboard.lastSleep')}</span>
            </div>
            <span className="font-mono text-xs font-bold text-neutral-800">
              {formatDuration(lastSession.durationSeconds, 's', t)}
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-between p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl">
            <span className="text-[11px] text-neutral-400 font-medium">{t('dashboard.monitoringStatus')}</span>
            <span className="font-mono text-[11px] font-bold text-neutral-600 uppercase">
              {t('common.statuses.awake')} / {t('common.statuses.calm')}
            </span>
          </div>
        )}

        {/* Action Row */}
        <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
          <span className="font-mono text-[10px] text-neutral-400 truncate max-w-[130px]">
            {lastEvent || t('dashboard.noAlerts')}
          </span>
          <Link
            to={`/residents/${id}`}
            className="font-bold text-neutral-900 hover:text-black flex items-center gap-1 group/btn"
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

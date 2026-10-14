import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Video, Clock, History, Sun, Moon } from 'lucide-react';
import SleepStatusBadge from './SleepStatusBadge';
import { formatDuration } from '../../utils/formatDuration';

const ResidentStatusCard = ({ resident }) => {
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

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl hover:border-neutral-400 transition-colors overflow-hidden flex flex-col justify-between h-full shadow-xs group">
      {/* Visual Thumbnail Area matching Reference Image 2 */}
      <div className="bg-neutral-50 aspect-[16/10] flex items-center justify-center relative border-b border-neutral-100 p-4">
        {/* Subtle Bed / Resident Icon */}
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
            {age} yrs · {gender} · Camera #{lastSession?.cameraId || '01'}
          </p>
        </div>

        {/* Dynamic Timing Boxes (Sleep & Awake) */}
        {status === 'SLEEPING' && currentSleepDuration !== null ? (
          <div className="flex items-center justify-between p-2.5 bg-neutral-900 text-white rounded-xl shadow-2xs">
            <div className="flex items-center space-x-1.5 text-neutral-300 text-[11px] font-semibold">
              <Moon className="w-3.5 h-3.5 text-neutral-200" />
              <span>Active Sleep</span>
            </div>
            <span className="font-mono text-xs font-bold text-white">
              {formatDuration(currentSleepDuration, 's')}
            </span>
          </div>
        ) : status === 'AWAKE' && awakeDurationSeconds !== null ? (
          <div className="flex items-center justify-between p-2.5 bg-white border border-neutral-300 rounded-xl shadow-2xs">
            <div className="flex items-center space-x-1.5 text-neutral-700 text-[11px] font-semibold">
              <Sun className="w-3.5 h-3.5 text-amber-600" />
              <span>Active Awake</span>
            </div>
            <span className="font-mono text-xs font-bold text-neutral-900">
              {formatDuration(awakeDurationSeconds, 's')}
            </span>
          </div>
        ) : lastSession?.durationSeconds ? (
          <div className="flex items-center justify-between p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl">
            <div className="flex items-center space-x-1.5 text-neutral-500 text-[11px] font-medium">
              <History className="w-3.5 h-3.5" />
              <span>Last Sleep</span>
            </div>
            <span className="font-mono text-xs font-bold text-neutral-800">
              {formatDuration(lastSession.durationSeconds, 's')}
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-between p-2.5 bg-neutral-50 border border-neutral-200 rounded-xl">
            <span className="text-[11px] text-neutral-400 font-medium">Monitoring status</span>
            <span className="font-mono text-[11px] font-bold text-neutral-600">AWAKE / CALM</span>
          </div>
        )}

        {/* Action Row */}
        <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-xs">
          <span className="font-mono text-[10px] text-neutral-400 truncate max-w-[130px]">
            {lastEvent || 'No alerts'}
          </span>
          <Link
            to={`/residents/${id}`}
            className="font-bold text-neutral-900 hover:text-black flex items-center gap-1 group/btn"
          >
            <span>Profile</span>
            <Eye className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResidentStatusCard;

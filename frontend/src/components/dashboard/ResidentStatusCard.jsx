import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Video, Clock, History } from 'lucide-react';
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

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col justify-between h-full">
      {/* Header Info */}
      <div className="p-5 border-b border-gray-50 bg-slate-50/30 flex items-start justify-between">
        <div>
          <h3 className="font-bold text-gray-900 text-base tracking-tight truncate max-w-[150px]">{name}</h3>
          <span className="text-xs text-gray-500 font-medium">
            Room {room} • Bed {bed}
          </span>
        </div>
        <SleepStatusBadge status={status} />
      </div>

      {/* Body Info */}
      <div className="p-5 space-y-4 flex-1">
        {/* Age and Gender */}
        <div className="flex justify-between items-center text-xs">
          <span className="text-gray-500 font-medium">Demographics</span>
          <span className="font-semibold text-gray-800 uppercase tracking-wide">
            {age} yrs • {gender}
          </span>
        </div>

        {/* Live Sleep Duration (if active session) */}
        {status === 'SLEEPING' && currentSleepDuration !== null && (
          <div className="flex items-center justify-between p-3 bg-emerald-50/50 border border-emerald-100/50 rounded-xl">
            <div className="flex items-center space-x-2 text-emerald-700">
              <Clock className="w-4 h-4" />
              <span className="text-xs font-semibold">Sleeping Duration</span>
            </div>
            <span className="text-sm font-bold text-emerald-800">
              {formatDuration(currentSleepDuration, 's')}
            </span>
          </div>
        )}

        {/* Last Completed Sleep Session duration */}
        {status === 'AWAKE' && lastSession && lastSession.durationSeconds && (
          <div className="flex items-center justify-between p-3 bg-indigo-50/30 border border-indigo-100/20 rounded-xl">
            <div className="flex items-center space-x-2 text-indigo-700">
              <Clock className="w-4 h-4" />
              <span className="text-xs font-semibold">Last Session</span>
            </div>
            <span className="text-sm font-bold text-indigo-900">
              {formatDuration(lastSession.durationSeconds, 's')}
            </span>
          </div>
        )}

        {/* Camera Info */}
        <div className="flex items-center justify-between text-xs pt-1">
          <div className="flex items-center space-x-1.5 text-gray-500 font-medium">
            <Video className="w-3.5 h-3.5" />
            <span>Camera ID</span>
          </div>
          <span className="font-mono font-semibold text-gray-700">
            {lastSession?.cameraId || 'None'}
          </span>
        </div>

        {/* Last Event */}
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center space-x-1.5 text-gray-500 font-medium">
            <History className="w-3.5 h-3.5" />
            <span>Last Log</span>
          </div>
          <span className="font-semibold text-gray-700">
            {lastEvent || 'N/A'}
          </span>
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-4 bg-gray-50/50 border-t border-gray-100 flex justify-end">
        <Link
          to={`/residents/${id}`}
          className="flex items-center space-x-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-white hover:bg-gray-100 border border-gray-200 px-3.5 py-2 rounded-xl transition-all shadow-sm"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>View Profile</span>
        </Link>
      </div>
    </div>
  );
};

export default ResidentStatusCard;

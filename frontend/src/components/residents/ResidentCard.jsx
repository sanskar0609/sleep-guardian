import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Edit, Trash2, Clock } from 'lucide-react';
import SleepStatusBadge from '../dashboard/SleepStatusBadge';
import { formatDuration } from '../../utils/formatDuration';
import { useAuth } from '../../hooks/useAuth';

const ResidentCard = ({ resident, onEdit, onDelete }) => {
  const { role } = useAuth();
  const isAdmin = role === 'ADMIN';
  const { id, name, age, gender, room, bed, status, currentSleepDuration, lastSession } = resident;

  let sleepDurationStr = 'N/A';
  if (status === 'SLEEPING' && currentSleepDuration !== null) {
    sleepDurationStr = formatDuration(currentSleepDuration, 's');
  } else if (lastSession && lastSession.durationSeconds) {
    sleepDurationStr = formatDuration(lastSession.durationSeconds, 's');
  }

  let awakeTimingStr = 'Active';
  if (status === 'AWAKE' && lastSession && lastSession.wakeTime) {
    const elapsedSecs = Math.max(0, Math.floor((new Date() - new Date(lastSession.wakeTime)) / 1000));
    awakeTimingStr = formatDuration(elapsedSecs, 's');
  } else if (status === 'SLEEPING') {
    awakeTimingStr = 'Asleep';
  }

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl shadow-2xs hover:border-neutral-400 transition-all overflow-hidden flex flex-col justify-between font-sans">
      {/* Header with Name and Status */}
      <div className="p-4 border-b border-neutral-100 bg-neutral-50/50 flex justify-between items-start">
        <div>
          <h4 className="font-bold text-neutral-900 text-sm leading-tight truncate">{name}</h4>
          <span className="inline-flex items-center px-1.5 py-0.5 mt-1 rounded text-[10px] font-mono font-bold bg-neutral-100 text-neutral-800 border border-neutral-200">
            {id}
          </span>
        </div>
        <SleepStatusBadge status={status} />
      </div>

      {/* Details list */}
      <div className="p-4 space-y-2.5 flex-1 text-xs">
        <div className="flex justify-between">
          <span className="text-neutral-400 font-medium">Age & Gender</span>
          <span className="font-mono font-semibold text-neutral-800 capitalize">{age} yrs • {gender.toLowerCase()}</span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-neutral-400 font-medium">Room & Bed</span>
          <span className="font-mono font-semibold text-neutral-800">RM {room} • BED {bed}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-neutral-400 font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-neutral-500" /> Sleep Duration
          </span>
          <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
            status === 'SLEEPING'
              ? 'text-neutral-900 bg-neutral-100 border-neutral-300'
              : 'text-neutral-600 bg-neutral-50 border-neutral-200'
          }`}>
            {sleepDurationStr}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-neutral-400 font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-neutral-500" /> Awake Timing
          </span>
          <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
            status === 'AWAKE'
              ? 'text-neutral-900 bg-neutral-100 border-neutral-300'
              : 'text-neutral-400 bg-neutral-50 border-neutral-200'
          }`}>
            {awakeTimingStr}
          </span>
        </div>
      </div>

      {/* Actions row */}
      <div className="p-3 bg-neutral-50/50 border-t border-neutral-100 flex items-center justify-between">
        <Link
          to={`/residents/${id}`}
          className="flex items-center space-x-1 text-xs font-bold text-neutral-900 hover:text-black bg-white hover:bg-neutral-100 border border-neutral-200 px-3 py-1.5 rounded-lg shadow-2xs transition"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Profile</span>
        </Link>

        {isAdmin && (
          <div className="flex items-center space-x-1">
            <button
              onClick={() => onEdit(resident)}
              className="p-1.5 text-neutral-500 hover:text-black hover:bg-neutral-100 rounded-lg transition"
              title="Edit Resident"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete(id)}
              className="p-1.5 text-neutral-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
              title="Delete Resident"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResidentCard;

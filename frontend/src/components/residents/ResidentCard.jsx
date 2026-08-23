import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Edit, Trash2, Clock, ShieldAlert } from 'lucide-react';
import SleepStatusBadge from '../dashboard/SleepStatusBadge';
import { formatDuration } from '../../utils/formatDuration';
import { useAuth } from '../../hooks/useAuth';

const ResidentCard = ({ resident, onEdit, onDelete }) => {
  const { role } = useAuth();
  const isAdmin = role === 'ADMIN';
  const { id, name, age, gender, room, bed, status, currentSleepDuration, lastSession } = resident;

  let durationStr = 'N/A';
  if (status === 'SLEEPING' && currentSleepDuration !== null) {
    durationStr = formatDuration(currentSleepDuration, 's');
  } else if (lastSession && lastSession.durationSeconds) {
    durationStr = formatDuration(lastSession.durationSeconds, 's');
  }

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col justify-between">
      {/* Header with Name and Status */}
      <div className="p-5 border-b border-gray-50 bg-slate-50/20 flex justify-between items-start">
        <div>
          <h4 className="font-bold text-gray-900 text-base leading-tight truncate">{name}</h4>
          <span className="text-[10px] font-mono text-gray-400">ID: {id}</span>
        </div>
        <SleepStatusBadge status={status} />
      </div>

      {/* Details list */}
      <div className="p-5 space-y-3 flex-1 text-xs">
        <div className="flex justify-between">
          <span className="text-gray-500 font-medium">Age & Gender</span>
          <span className="font-semibold text-gray-800 capitalize">{age} yrs • {gender.toLowerCase()}</span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-gray-500 font-medium">Room & Bed</span>
          <span className="font-semibold text-gray-800">Room {room} • Bed {bed}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-gray-500 font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Sleep Duration
          </span>
          <span className="font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
            {durationStr}
          </span>
        </div>
      </div>

      {/* Actions row */}
      <div className="p-4 bg-slate-50/50 border-t border-gray-100 flex items-center justify-between">
        <Link
          to={`/residents/${id}`}
          className="flex items-center space-x-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-white hover:bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg shadow-xs transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Profile</span>
        </Link>

        {isAdmin && (
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => onEdit(resident)}
              className="p-1.5 text-amber-600 hover:bg-amber-50 hover:text-amber-700 rounded-lg border border-transparent hover:border-amber-200 transition-all"
              title="Edit Resident"
            >
              <Edit className="w-4.5 h-4.5" />
            </button>
            <button
              onClick={() => onDelete(id)}
              className="p-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg border border-transparent hover:border-rose-200 transition-all"
              title="Delete Resident"
            >
              <Trash2 className="w-4.5 h-4.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResidentCard;

import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, Edit, Trash2, Clock } from 'lucide-react';
import SleepStatusBadge from '../dashboard/SleepStatusBadge';
import { formatDuration } from '../../utils/formatDuration';
import { useAuth } from '../../hooks/useAuth';

const ResidentCard = ({ resident, onEdit, onDelete }) => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const isAdmin = role === 'ADMIN';
  const { id, name, age, gender, room, bed, status, currentSleepDuration, lastSession } = resident;

  let sleepDurationStr = '--';
  if (status === 'SLEEPING' && currentSleepDuration !== null) {
    sleepDurationStr = formatDuration(currentSleepDuration, 's', t);
  } else if (lastSession && lastSession.durationSeconds) {
    sleepDurationStr = formatDuration(lastSession.durationSeconds, 's', t);
  }

  let awakeTimingStr = t('common.active');
  if (status === 'AWAKE' && lastSession && lastSession.wakeTime) {
    const elapsedSecs = Math.max(0, Math.floor((new Date() - new Date(lastSession.wakeTime)) / 1000));
    awakeTimingStr = formatDuration(elapsedSecs, 's', t);
  } else if (status === 'SLEEPING') {
    awakeTimingStr = t('dashboard.sleeping');
  }

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs hover:border-blue-300 hover:shadow-sm transition-all overflow-hidden flex flex-col justify-between font-sans">
      {/* Header with Name and Status */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex justify-between items-start">
        <div>
          <h4 className="font-bold text-slate-900 text-sm leading-tight truncate">{name}</h4>
          <span className="inline-flex items-center px-1.5 py-0.5 mt-1 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
            {id}
          </span>
        </div>
        <SleepStatusBadge status={status} />
      </div>

      {/* Details list */}
      <div className="p-4 space-y-2.5 flex-1 text-xs">
        <div className="flex justify-between">
          <span className="text-slate-400 font-medium">{t('residents.table.ageGender')}</span>
          <span className="font-mono font-semibold text-slate-800 capitalize">{age} {t('common.yearsShort')} • {gender.toLowerCase()}</span>
        </div>
        
        <div className="flex justify-between">
          <span className="text-slate-400 font-medium">{t('residents.table.roomBed')}</span>
          <span className="font-mono font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/60">{t('dashboard.room')} {room} • {t('dashboard.bed')} {bed}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-400 font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-teal-600" /> {t('residents.table.sleepDuration')}
          </span>
          <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
            status === 'SLEEPING'
              ? 'text-teal-700 bg-teal-50 border-teal-200'
              : 'text-slate-600 bg-slate-50 border-slate-200'
          }`}>
            {sleepDurationStr}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-slate-400 font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-500" /> {t('residents.table.awakeTiming')}
          </span>
          <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
            status === 'AWAKE'
              ? 'text-amber-700 bg-amber-50 border-amber-200'
              : 'text-slate-400 bg-slate-50 border-slate-200'
          }`}>
            {awakeTimingStr}
          </span>
        </div>
      </div>

      {/* Actions row */}
      <div className="p-3 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between">
        <Link
          to={`/residents/${id}`}
          className="flex items-center space-x-1 text-xs font-bold text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200/70 px-3 py-1.5 rounded-lg shadow-2xs transition"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{t('dashboard.profile')}</span>
        </Link>

        {isAdmin && (
          <div className="flex items-center space-x-1">
            <button
              onClick={() => onEdit(resident)}
              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
              title={t('residents.table.editResident')}
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete(id)}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
              title={t('residents.table.deleteResident')}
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

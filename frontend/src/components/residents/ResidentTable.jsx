import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eye, Edit, Trash2 } from 'lucide-react';
import SleepStatusBadge from '../dashboard/SleepStatusBadge';
import { formatDuration } from '../../utils/formatDuration';
import { useAuth } from '../../hooks/useAuth';

const ResidentTable = ({ residents = [], onEdit, onDelete }) => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const isAdmin = role === 'ADMIN';

  return (
    <div className="overflow-x-auto w-full border border-slate-200/80 rounded-2xl bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-100 text-left text-xs text-slate-700">
        <thead className="bg-slate-50/80 text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
          <tr>
            <th scope="col" className="px-5 py-3.5">{t('residents.table.resident')}</th>
            <th scope="col" className="px-5 py-3.5">{t('residents.table.ageGender')}</th>
            <th scope="col" className="px-5 py-3.5">{t('residents.table.roomBed')}</th>
            <th scope="col" className="px-5 py-3.5">{t('residents.table.status')}</th>
            <th scope="col" className="px-5 py-3.5">{t('residents.table.sleepDuration')}</th>
            <th scope="col" className="px-5 py-3.5">{t('residents.table.awakeTiming')}</th>
            <th scope="col" className="px-5 py-3.5 text-right">{t('residents.table.actions')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white font-medium text-slate-900">
          {residents.map((resident) => {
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
              <tr key={id} className="hover:bg-slate-50/70 transition duration-150">
                <td className="px-5 py-4 whitespace-nowrap">
                  <div className="flex flex-col">
                    <span className="font-bold text-slate-900 text-xs">{name}</span>
                    <span className="inline-flex items-center px-1.5 py-0.5 mt-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200 max-w-fit">
                      {id}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-4 whitespace-nowrap text-slate-600 font-mono">
                  {age} {t('common.yearsShort')} • <span className="capitalize">{gender.toLowerCase()}</span>
                </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-[11px] font-mono font-bold rounded-md border border-blue-200/70">
                    {t('dashboard.room')} {room} • {t('dashboard.bed')} {bed}
                  </span>
                </td>
                <td className="px-5 py-4 whitespace-nowrap">
                  <SleepStatusBadge status={status} />
                </td>
                <td className="px-5 py-4 whitespace-nowrap font-mono font-bold">
                  {status === 'SLEEPING' ? (
                    <span className="inline-flex items-center gap-1.5 text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200/80">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse"></span>
                      {sleepDurationStr}
                    </span>
                  ) : (
                    <span className="text-slate-500 font-normal">{sleepDurationStr}</span>
                  )}
                </td>
                <td className="px-5 py-4 whitespace-nowrap font-mono font-bold">
                  {status === 'AWAKE' ? (
                    <span className="inline-flex items-center gap-1.5 text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/80">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                      {awakeTimingStr}
                    </span>
                  ) : (
                    <span className="text-slate-400 font-normal">{awakeTimingStr}</span>
                  )}
                </td>
                <td className="px-5 py-4 whitespace-nowrap text-right">
                  <div className="flex items-center justify-end space-x-1">
                    {/* View Details */}
                    <Link
                      to={`/residents/${id}`}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      title={t('residents.table.viewProfile')}
                    >
                      <Eye className="w-4 h-4" />
                    </Link>

                    {/* Admin Actions */}
                    {isAdmin && (
                      <>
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
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default ResidentTable;

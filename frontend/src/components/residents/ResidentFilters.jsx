import React from 'react';
import { useTranslation } from 'react-i18next';
import { Filter } from 'lucide-react';

const ResidentFilters = ({
  status,
  onStatusChange,
  gender,
  onGenderChange,
  room,
  onRoomChange,
  rooms = []
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="flex items-center space-x-1.5 text-slate-500 text-xs font-mono font-bold uppercase">
        <Filter className="w-3.5 h-3.5 text-blue-600" />
        <span>{t('residents.filterLabel')}</span>
      </div>

      {/* Status Filter */}
      <select
        value={status}
        onChange={(e) => onStatusChange(e.target.value)}
        aria-label="Filter by Status"
        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
      >
        <option value="ALL">{t('residents.allStatuses')}</option>
        <option value="SLEEPING">{t('dashboard.sleepingNow')}</option>
        <option value="AWAKE">{t('dashboard.awakeNow')}</option>
        <option value="OFFLINE">Offline</option>
        <option value="UNKNOWN">--</option>
      </select>

      {/* Gender Filter */}
      <select
        value={gender}
        onChange={(e) => onGenderChange(e.target.value)}
        aria-label="Filter by Gender"
        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
      >
        <option value="ALL">{t('residents.allGenders')}</option>
        <option value="MALE">Male</option>
        <option value="FEMALE">Female</option>
        <option value="OTHER">Other</option>
      </select>

      {/* Room Filter */}
      <select
        value={room}
        onChange={(e) => onRoomChange(e.target.value)}
        aria-label="Filter by Room"
        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
      >
        <option value="ALL">{t('residents.allRooms')}</option>
        {rooms.filter(r => r !== 'ALL').map((rm) => (
          <option key={rm} value={rm}>
            {t('residents.roomPrefix')} {rm}
          </option>
        ))}
      </select>
    </div>
  );
};

export default ResidentFilters;

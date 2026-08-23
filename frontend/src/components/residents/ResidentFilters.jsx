import React from 'react';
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
  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Icon label */}
      <div className="flex items-center space-x-1.5 text-gray-500 text-sm font-semibold">
        <Filter className="w-4 h-4" />
        <span>Filters:</span>
      </div>

      {/* Status Filter */}
      <select
        value={status}
        onChange={(e) => onStatusChange(e.target.value)}
        className="px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
      >
        <option value="ALL">All Statuses</option>
        <option value="SLEEPING">Sleeping</option>
        <option value="AWAKE">Awake</option>
        <option value="OFFLINE">Offline</option>
        <option value="UNKNOWN">Unknown</option>
      </select>

      {/* Gender Filter */}
      <select
        value={gender}
        onChange={(e) => onGenderChange(e.target.value)}
        className="px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
      >
        <option value="ALL">All Genders</option>
        <option value="MALE">Male</option>
        <option value="FEMALE">Female</option>
        <option value="OTHER">Other</option>
      </select>

      {/* Room Filter */}
      <select
        value={room}
        onChange={(e) => onRoomChange(e.target.value)}
        className="px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-200"
      >
        <option value="ALL">All Rooms</option>
        {rooms.filter(r => r !== 'ALL').map((rm) => (
          <option key={rm} value={rm}>
            Room {rm}
          </option>
        ))}
      </select>
    </div>
  );
};

export default ResidentFilters;

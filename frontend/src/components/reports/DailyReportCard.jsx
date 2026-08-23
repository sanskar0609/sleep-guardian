import React from 'react';
import { Clock, Ban, Activity, Compass, Calendar } from 'lucide-react';
import { formatDuration } from '../../utils/formatDuration';
import { formatDate } from '../../utils/formatDate';

const DailyReportCard = ({ report }) => {
  const { date, durationMinutes, interruptions, movementAvg, efficiencyPct } = report;

  // Color code sleep efficiency
  const getEfficiencyColor = (pct) => {
    if (pct >= 90) return 'text-emerald-600 bg-emerald-50 border-emerald-100';
    if (pct >= 75) return 'text-indigo-600 bg-indigo-50 border-indigo-100';
    if (pct >= 50) return 'text-amber-600 bg-amber-50 border-amber-100';
    return 'text-rose-600 bg-rose-50 border-rose-100';
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
      {/* Date Header */}
      <div className="px-5 py-4 border-b border-gray-50 bg-slate-50/40 flex items-center justify-between">
        <div className="flex items-center space-x-2 text-gray-700">
          <Calendar className="w-4.5 h-4.5 text-gray-400" />
          <span className="font-bold text-gray-900 text-sm tracking-tight">
            {formatDate(date)}
          </span>
        </div>
        <span className="text-[10px] text-gray-400 font-mono">{date}</span>
      </div>

      {/* Grid Stats */}
      <div className="p-5 grid grid-cols-2 gap-4">
        {/* Sleep Duration */}
        <div className="space-y-1">
          <div className="flex items-center space-x-1.5 text-gray-400 text-xs font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>Sleep Duration</span>
          </div>
          <p className="text-base font-bold text-gray-900">
            {formatDuration(durationMinutes)}
          </p>
        </div>

        {/* Efficiency */}
        <div className="space-y-1">
          <div className="flex items-center space-x-1.5 text-gray-400 text-xs font-semibold">
            <Compass className="w-3.5 h-3.5" />
            <span>Efficiency</span>
          </div>
          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold border ${getEfficiencyColor(efficiencyPct)}`}>
            {efficiencyPct ? `${Math.round(efficiencyPct)}%` : '0%'}
          </span>
        </div>

        {/* Interruptions */}
        <div className="space-y-1">
          <div className="flex items-center space-x-1.5 text-gray-400 text-xs font-semibold">
            <Ban className="w-3.5 h-3.5" />
            <span>Interruptions</span>
          </div>
          <p className="text-base font-bold text-gray-900">
            {interruptions !== undefined && interruptions !== null ? interruptions : 0}
          </p>
        </div>

        {/* Movement Average */}
        <div className="space-y-1">
          <div className="flex items-center space-x-1.5 text-gray-400 text-xs font-semibold">
            <Activity className="w-3.5 h-3.5" />
            <span>Movement Avg</span>
          </div>
          <p className="text-base font-bold text-gray-900">
            {movementAvg !== undefined && movementAvg !== null ? movementAvg.toFixed(3) : '0.000'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default DailyReportCard;

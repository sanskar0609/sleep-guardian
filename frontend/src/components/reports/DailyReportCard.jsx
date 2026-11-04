import React from 'react';
import { useTranslation } from 'react-i18next';
import { Moon, Sun, Ban, Activity, Compass, Calendar, Download } from 'lucide-react';
import { formatDuration } from '../../utils/formatDuration';
import { formatDate } from '../../utils/formatDate';

const DailyReportCard = ({ report, onDownload }) => {
  const { t } = useTranslation();
  const { date, durationMinutes, interruptions, movementAvg, efficiencyPct, awakeMinutes: reportAwake } = report;
  const awakeMinutes = reportAwake != null ? reportAwake : Math.max(0, 1440 - (durationMinutes || 0));

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs hover:border-blue-300 hover:shadow-md transition-all overflow-hidden font-sans group">
      {/* Date Header */}
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
        <div className="flex items-center space-x-2 text-slate-800">
          <Calendar className="w-3.5 h-3.5 text-blue-600" />
          <span className="font-bold text-slate-900 text-xs tracking-tight">
            {formatDate(date, t)}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-[10px] text-slate-400 font-mono">{date}</span>
          {onDownload && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDownload(report);
              }}
              title={t('reports.downloadDailyReport')}
              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Primary Timing Dual Bar */}
      <div className="p-3 bg-slate-50/40 border-b border-slate-100 grid grid-cols-2 gap-2 text-xs">
        {/* Sleep Duration */}
        <div className="p-2.5 bg-teal-50 border border-teal-200/80 rounded-xl space-y-0.5 shadow-2xs">
          <div className="flex items-center space-x-1 text-teal-700 text-[10px] font-mono font-bold uppercase">
            <Moon className="w-3 h-3 text-teal-600" />
            <span>{t('reports.metrics.sleepDuration')}</span>
          </div>
          <p className="text-sm font-extrabold font-mono text-teal-950">
            {formatDuration(durationMinutes, 'minutes', t)}
          </p>
        </div>

        {/* Awake Timing */}
        <div className="p-2.5 bg-amber-50 border border-amber-200/80 rounded-xl space-y-0.5 shadow-2xs">
          <div className="flex items-center space-x-1 text-amber-700 text-[10px] font-mono font-bold uppercase">
            <Sun className="w-3 h-3 text-amber-600" />
            <span>{t('reports.metrics.awakeTiming')}</span>
          </div>
          <p className="text-sm font-extrabold font-mono text-amber-950">
            {formatDuration(awakeMinutes, 'minutes', t)}
          </p>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="p-4 grid grid-cols-3 gap-2.5">
        {/* Efficiency */}
        <div className="space-y-0.5">
          <div className="flex items-center space-x-1 text-slate-400 text-[9px] font-mono font-bold uppercase">
            <Compass className="w-2.5 h-2.5 text-slate-500" />
            <span>{t('reports.metrics.efficiency')}</span>
          </div>
          <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-teal-50 text-teal-700 border border-teal-200">
            {efficiencyPct ? `${Math.round(efficiencyPct)}%` : '0%'}
          </span>
        </div>

        {/* Interruptions */}
        <div className="space-y-0.5">
          <div className="flex items-center space-x-1 text-slate-400 text-[9px] font-mono font-bold uppercase">
            <Ban className="w-2.5 h-2.5 text-slate-500" />
            <span>{t('reports.metrics.interruptions')}</span>
          </div>
          <p className="text-xs font-bold font-mono text-slate-800">
            {interruptions !== undefined && interruptions !== null ? interruptions : 0}
          </p>
        </div>

        {/* Movement Average */}
        <div className="space-y-0.5">
          <div className="flex items-center space-x-1 text-slate-400 text-[9px] font-mono font-bold uppercase">
            <Activity className="w-2.5 h-2.5 text-slate-500" />
            <span>{t('reports.metrics.movement')}</span>
          </div>
          <p className="text-xs font-bold font-mono text-slate-800">
            {movementAvg !== undefined && movementAvg !== null ? movementAvg.toFixed(3) : '0.000'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default DailyReportCard;

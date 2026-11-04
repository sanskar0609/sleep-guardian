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
    <div className="bg-white border border-neutral-200 rounded-2xl shadow-2xs hover:border-neutral-400 transition-all overflow-hidden font-sans">
      {/* Date Header */}
      <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50/60 flex items-center justify-between">
        <div className="flex items-center space-x-2 text-neutral-800">
          <Calendar className="w-3.5 h-3.5 text-neutral-500" />
          <span className="font-bold text-neutral-900 text-xs tracking-tight">
            {formatDate(date, t)}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-[10px] text-neutral-400 font-mono">{date}</span>
          {onDownload && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDownload(report);
              }}
              title={t('reports.downloadDailyReport')}
              className="p-1 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-200/60 rounded-md transition"
            >
              <Download className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Primary Timing Dual Bar */}
      <div className="p-3 bg-neutral-50/40 border-b border-neutral-100 grid grid-cols-2 gap-2 text-xs">
        {/* Sleep Duration */}
        <div className="p-2.5 bg-white border border-neutral-200 rounded-xl space-y-0.5 shadow-2xs">
          <div className="flex items-center space-x-1 text-neutral-500 text-[10px] font-mono font-bold uppercase">
            <Moon className="w-3 h-3 text-neutral-800" />
            <span>{t('reports.metrics.sleepDuration')}</span>
          </div>
          <p className="text-sm font-extrabold font-mono text-neutral-900">
            {formatDuration(durationMinutes, 'minutes', t)}
          </p>
        </div>

        {/* Awake Timing */}
        <div className="p-2.5 bg-white border border-neutral-200 rounded-xl space-y-0.5 shadow-2xs">
          <div className="flex items-center space-x-1 text-neutral-500 text-[10px] font-mono font-bold uppercase">
            <Sun className="w-3 h-3 text-amber-600" />
            <span>{t('reports.metrics.awakeTiming')}</span>
          </div>
          <p className="text-sm font-extrabold font-mono text-neutral-900">
            {formatDuration(awakeMinutes, 'minutes', t)}
          </p>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="p-4 grid grid-cols-3 gap-2.5">
        {/* Efficiency */}
        <div className="space-y-0.5">
          <div className="flex items-center space-x-1 text-neutral-400 text-[9px] font-mono font-bold uppercase">
            <Compass className="w-2.5 h-2.5 text-neutral-500" />
            <span>{t('reports.metrics.efficiency')}</span>
          </div>
          <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-neutral-100 text-neutral-900 border border-neutral-200">
            {efficiencyPct ? `${Math.round(efficiencyPct)}%` : '0%'}
          </span>
        </div>

        {/* Interruptions */}
        <div className="space-y-0.5">
          <div className="flex items-center space-x-1 text-neutral-400 text-[9px] font-mono font-bold uppercase">
            <Ban className="w-2.5 h-2.5 text-neutral-500" />
            <span>{t('reports.metrics.interruptions')}</span>
          </div>
          <p className="text-xs font-bold font-mono text-neutral-900">
            {interruptions !== undefined && interruptions !== null ? interruptions : 0}
          </p>
        </div>

        {/* Movement Average */}
        <div className="space-y-0.5">
          <div className="flex items-center space-x-1 text-neutral-400 text-[9px] font-mono font-bold uppercase">
            <Activity className="w-2.5 h-2.5 text-neutral-500" />
            <span>{t('reports.metrics.movement')}</span>
          </div>
          <p className="text-xs font-bold font-mono text-neutral-900">
            {movementAvg !== undefined && movementAvg !== null ? movementAvg.toFixed(3) : '0.000'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default DailyReportCard;

import React from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Calendar, 
  Clock, 
  Moon,
  Sun,
  ChevronUp, 
  ChevronDown, 
  Activity, 
  Compass, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle,
  Download
} from 'lucide-react';
import { formatDuration } from '../../utils/formatDuration';

const MonthlyReportCard = ({ report, onDownload }) => {
  const { t } = useTranslation();
  const {
    averageSleepMinutes = 0,
    maximumSleepMinutes = 0,
    minimumSleepMinutes = 0,
    averageSleepTime = 'N/A',
    averageWakeTime = 'N/A',
    averageInterruptions = 0,
    averageMovement = 0,
    averageEfficiencyPct = 0,
    trend = 'UNKNOWN',
    averageAwakeMinutes: reportAvgAwake
  } = report;

  const averageAwakeMinutes = reportAvgAwake != null ? reportAvgAwake : Math.max(0, 1440 - (averageSleepMinutes || 0));

  const getTrendStyle = (tr) => {
    const uppercaseTrend = String(tr || '').toUpperCase();
    if (uppercaseTrend === 'IMPROVING') {
      return {
        icon: TrendingUp,
        label: t('reports.trends.improving')
      };
    }
    if (uppercaseTrend === 'DECLINING' || uppercaseTrend === 'WORSE') {
      return {
        icon: TrendingDown,
        label: t('reports.trends.declining')
      };
    }
    return {
      icon: AlertCircle,
      label: t('reports.trends.stable')
    };
  };

  const trendConfig = getTrendStyle(trend);
  const TrendIcon = trendConfig.icon;

  const cardItems = [
    {
      title: t('reports.metrics.averageSleep'),
      value: formatDuration(averageSleepMinutes, 'minutes', t),
      icon: Moon
    },
    {
      title: t('reports.metrics.averageAwake'),
      value: formatDuration(averageAwakeMinutes, 'minutes', t),
      icon: Sun
    },
    {
      title: t('reports.metrics.peakSleep'),
      value: formatDuration(maximumSleepMinutes, 'minutes', t),
      icon: ChevronUp
    },
    {
      title: t('reports.metrics.shortestSleep'),
      value: formatDuration(minimumSleepMinutes, 'minutes', t),
      icon: ChevronDown
    },
    {
      title: t('reports.metrics.avgEfficiency'),
      value: `${Math.round(averageEfficiencyPct)}%`,
      icon: Compass
    },
    {
      title: t('reports.metrics.avgBedtime'),
      value: averageSleepTime || 'N/A',
      icon: Calendar
    },
    {
      title: t('reports.metrics.avgWakeup'),
      value: averageWakeTime || 'N/A',
      icon: Calendar
    },
    {
      title: t('reports.metrics.avgInterruptions'),
      value: averageInterruptions !== null ? parseFloat(Number(averageInterruptions).toFixed(1)) : 0,
      icon: Activity
    },
    {
      title: t('reports.metrics.avgMovement'),
      value: averageMovement !== null ? parseFloat(Number(averageMovement).toFixed(3)) : '0.000',
      icon: Activity
    }
  ];

  return (
    <div className="space-y-4 font-sans">
      {/* Trend banner */}
      <div className="p-4 bg-white border border-neutral-200 rounded-2xl flex items-center justify-between shadow-2xs">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-neutral-900 text-white rounded-xl">
            <TrendIcon className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-neutral-900 text-xs">{t('reports.metrics.trend')}</h4>
            <p className="text-[11px] text-neutral-400 font-mono">Calculated from 30-day sleep duration stability</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className="font-mono text-xs font-bold text-neutral-900 bg-neutral-100 border border-neutral-200 px-3 py-1 rounded-lg uppercase">
            {trendConfig.label}
          </span>
          {onDownload && (
            <button
              type="button"
              onClick={onDownload}
              className="flex items-center space-x-1 px-3 py-1 bg-black hover:bg-neutral-800 text-white font-mono text-xs font-bold rounded-lg transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('common.export')} CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid items */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {cardItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <div key={index} className="p-4 bg-white border border-neutral-200 rounded-2xl shadow-2xs space-y-2 hover:border-neutral-400 transition">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold text-neutral-400 tracking-wider uppercase">
                  {item.title}
                </span>
                <div className="p-1.5 rounded-lg bg-neutral-100 text-neutral-800 border border-neutral-200 flex items-center justify-center">
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <h3 className="text-lg font-bold font-mono text-neutral-900 tracking-tight">
                {item.value}
              </h3>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MonthlyReportCard;

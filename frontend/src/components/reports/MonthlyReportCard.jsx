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
        label: t('reports.trends.improving'),
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        iconBg: 'bg-emerald-600 text-white'
      };
    }
    if (uppercaseTrend === 'DECLINING' || uppercaseTrend === 'WORSE') {
      return {
        icon: TrendingDown,
        label: t('reports.trends.declining'),
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        iconBg: 'bg-rose-600 text-white'
      };
    }
    return {
      icon: AlertCircle,
      label: t('reports.trends.stable'),
      badge: 'bg-blue-50 text-blue-700 border-blue-200',
      iconBg: 'bg-blue-600 text-white'
    };
  };

  const trendConfig = getTrendStyle(trend);
  const TrendIcon = trendConfig.icon;

  const cardItems = [
    {
      title: t('reports.metrics.averageSleep'),
      value: formatDuration(averageSleepMinutes, 'minutes', t),
      icon: Moon,
      color: 'teal'
    },
    {
      title: t('reports.metrics.averageAwake'),
      value: formatDuration(averageAwakeMinutes, 'minutes', t),
      icon: Sun,
      color: 'amber'
    },
    {
      title: t('reports.metrics.peakSleep'),
      value: formatDuration(maximumSleepMinutes, 'minutes', t),
      icon: ChevronUp,
      color: 'blue'
    },
    {
      title: t('reports.metrics.shortestSleep'),
      value: formatDuration(minimumSleepMinutes, 'minutes', t),
      icon: ChevronDown,
      color: 'indigo'
    },
    {
      title: t('reports.metrics.avgEfficiency'),
      value: `${Math.round(averageEfficiencyPct)}%`,
      icon: Compass,
      color: 'teal'
    },
    {
      title: t('reports.metrics.avgBedtime'),
      value: averageSleepTime || 'N/A',
      icon: Calendar,
      color: 'blue'
    },
    {
      title: t('reports.metrics.avgWakeup'),
      value: averageWakeTime || 'N/A',
      icon: Calendar,
      color: 'blue'
    },
    {
      title: t('reports.metrics.avgInterruptions'),
      value: averageInterruptions !== null ? parseFloat(Number(averageInterruptions).toFixed(1)) : 0,
      icon: Activity,
      color: 'amber'
    },
    {
      title: t('reports.metrics.avgMovement'),
      value: averageMovement !== null ? parseFloat(Number(averageMovement).toFixed(3)) : '0.000',
      icon: Activity,
      color: 'indigo'
    }
  ];

  const iconColors = {
    teal: 'bg-teal-50 text-teal-600 border-teal-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100'
  };

  return (
    <div className="space-y-4 font-sans">
      {/* Trend banner */}
      <div className="p-4 bg-white border border-slate-200/90 rounded-2xl flex items-center justify-between shadow-xs">
        <div className="flex items-center space-x-3.5">
          <div className={`p-2.5 ${trendConfig.iconBg} rounded-xl shadow-xs`}>
            <TrendIcon className="w-4.5 h-4.5" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-xs">{t('reports.metrics.trend')}</h4>
            <p className="text-[11px] text-slate-500 font-mono">Calculated from 30-day sleep duration stability</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`font-mono text-xs font-bold px-3 py-1 rounded-lg uppercase border shadow-2xs ${trendConfig.badge}`}>
            {trendConfig.label}
          </span>
          {onDownload && (
            <button
              type="button"
              onClick={onDownload}
              className="flex items-center space-x-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-xs font-bold rounded-lg transition shadow-2xs"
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
          const iconColor = iconColors[item.color] || iconColors.blue;
          return (
            <div key={index} className="p-4 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-2 hover:border-blue-300 hover:shadow-sm transition">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold text-slate-500 tracking-wider uppercase">
                  {item.title}
                </span>
                <div className={`p-1.5 rounded-lg border flex items-center justify-center ${iconColor}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <h3 className="text-lg font-bold font-mono text-slate-900 tracking-tight">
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

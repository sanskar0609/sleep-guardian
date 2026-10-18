import React from 'react';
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

  const getTrendStyle = (t) => {
    const uppercaseTrend = String(t || '').toUpperCase();
    if (uppercaseTrend === 'IMPROVING') {
      return {
        icon: TrendingUp,
        label: 'Improving Trend'
      };
    }
    if (uppercaseTrend === 'DECLINING' || uppercaseTrend === 'WORSE') {
      return {
        icon: TrendingDown,
        label: 'Declining Trend'
      };
    }
    return {
      icon: AlertCircle,
      label: 'Stable Sleep Pattern'
    };
  };

  const trendConfig = getTrendStyle(trend);
  const TrendIcon = trendConfig.icon;

  const cardItems = [
    {
      title: 'Average Sleep',
      value: formatDuration(averageSleepMinutes),
      icon: Moon
    },
    {
      title: 'Average Awake',
      value: formatDuration(averageAwakeMinutes),
      icon: Sun
    },
    {
      title: 'Peak Sleep',
      value: formatDuration(maximumSleepMinutes),
      icon: ChevronUp
    },
    {
      title: 'Shortest Sleep',
      value: formatDuration(minimumSleepMinutes),
      icon: ChevronDown
    },
    {
      title: 'Avg Efficiency',
      value: `${Math.round(averageEfficiencyPct)}%`,
      icon: Compass
    },
    {
      title: 'Avg Bedtime',
      value: averageSleepTime || 'N/A',
      icon: Calendar
    },
    {
      title: 'Avg Wakeup',
      value: averageWakeTime || 'N/A',
      icon: Calendar
    },
    {
      title: 'Avg Interruptions',
      value: averageInterruptions !== null ? parseFloat(Number(averageInterruptions).toFixed(1)) : 0,
      icon: Activity
    },
    {
      title: 'Avg Movement Score',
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
            <h4 className="font-bold text-neutral-900 text-xs">Monthly Sleep Trend Analysis</h4>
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
              <span>Export CSV</span>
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

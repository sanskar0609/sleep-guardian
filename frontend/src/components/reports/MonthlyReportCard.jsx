import React from 'react';
import { 
  Calendar, 
  Clock, 
  ChevronUp, 
  ChevronDown, 
  Activity, 
  ActivitySquare, 
  Compass, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle 
} from 'lucide-react';
import { formatDuration } from '../../utils/formatDuration';

const MonthlyReportCard = ({ report }) => {
  const {
    averageSleepMinutes = 0,
    maximumSleepMinutes = 0,
    minimumSleepMinutes = 0,
    averageSleepTime = 'N/A',
    averageWakeTime = 'N/A',
    averageInterruptions = 0,
    averageMovement = 0,
    averageEfficiencyPct = 0,
    trend = 'UNKNOWN'
  } = report;

  // Trend formatting
  const getTrendStyle = (t) => {
    const uppercaseTrend = String(t || '').toUpperCase();
    if (uppercaseTrend === 'IMPROVING') {
      return {
        bg: 'bg-emerald-50 border-emerald-100',
        text: 'text-emerald-700',
        icon: TrendingUp,
        label: 'Improving'
      };
    }
    if (uppercaseTrend === 'DECLINING' || uppercaseTrend === 'WORSE') {
      return {
        bg: 'bg-rose-50 border-rose-100',
        text: 'text-rose-700',
        icon: TrendingDown,
        label: 'Declining'
      };
    }
    return {
      bg: 'bg-slate-50 border-slate-200',
      text: 'text-slate-700',
      icon: AlertCircle,
      label: 'Stable'
    };
  };

  const trendConfig = getTrendStyle(trend);
  const TrendIcon = trendConfig.icon;

  const cardItems = [
    {
      title: 'Average Sleep',
      value: formatDuration(averageSleepMinutes),
      icon: Clock,
      color: 'indigo'
    },
    {
      title: 'Best Sleep',
      value: formatDuration(maximumSleepMinutes),
      icon: ChevronUp,
      color: 'green'
    },
    {
      title: 'Lowest Sleep',
      value: formatDuration(minimumSleepMinutes),
      icon: ChevronDown,
      color: 'rose'
    },
    {
      title: 'Average Efficiency',
      value: `${Math.round(averageEfficiencyPct)}%`,
      icon: Compass,
      color: 'emerald'
    },
    {
      title: 'Avg bedtime',
      value: averageSleepTime || 'N/A',
      icon: Calendar,
      color: 'amber'
    },
    {
      title: 'Avg wakeup',
      value: averageWakeTime || 'N/A',
      icon: Calendar,
      color: 'sky'
    },
    {
      title: 'Avg Interruptions',
      value: averageInterruptions !== null ? parseFloat(Number(averageInterruptions).toFixed(1)) : 0,
      icon: ActivitySquare,
      color: 'violet'
    },
    {
      title: 'Avg Movement',
      value: averageMovement !== null ? parseFloat(Number(averageMovement).toFixed(3)) : 0.000,
      icon: Activity,
      color: 'rose'
    }
  ];

  const colorStyles = {
    indigo: 'bg-indigo-50 border-indigo-100/50 text-indigo-600',
    green: 'bg-emerald-50 border-emerald-100/50 text-emerald-600',
    rose: 'bg-rose-50 border-rose-100/50 text-rose-600',
    emerald: 'bg-teal-50 border-teal-100/50 text-teal-600',
    amber: 'bg-amber-50 border-amber-100/50 text-amber-600',
    sky: 'bg-sky-50 border-sky-100/50 text-sky-600',
    violet: 'bg-violet-50 border-violet-100/50 text-violet-600'
  };

  return (
    <div className="space-y-6">
      {/* Trend banner */}
      <div className={`p-4 border rounded-2xl flex items-center justify-between shadow-xs ${trendConfig.bg} ${trendConfig.text}`}>
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-white rounded-lg shadow-sm">
            <TrendIcon className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm tracking-tight">Monthly Sleep Trend</h4>
            <p className="text-xs opacity-80 font-medium">Derived from sleep duration stability</p>
          </div>
        </div>
        <span className="text-sm font-extrabold uppercase tracking-wider">
          {trendConfig.label}
        </span>
      </div>

      {/* Grid items */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cardItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <div key={index} className="p-5 bg-white border border-gray-100 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-400 tracking-wide uppercase">
                  {item.title}
                </span>
                <div className={`p-1.5 rounded-lg border flex items-center justify-center ${colorStyles[item.color] || colorStyles.indigo}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <h3 className="text-xl font-bold text-gray-950 tracking-tight">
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

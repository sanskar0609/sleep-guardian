import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const SleepDurationChart = ({ dailyReports = [], year, month }) => {
  const { t, i18n } = useTranslation();
  const daysInMonth = new Date(year, month, 0).getDate();
  
  const chartData = Array.from({ length: daysInMonth }, (_, idx) => {
    const day = idx + 1;
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const report = dailyReports.find(r => r.date === dateStr);
    
    const sleepMins = report?.durationMinutes;
    const awakeMins = report ? (report.awakeMinutes != null ? report.awakeMinutes : Math.max(0, 1440 - (report.durationMinutes || 0))) : null;

    const localeCode = i18n.language === 'mr' ? 'mr-IN' : i18n.language === 'hi' ? 'hi-IN' : 'en-US';

    return {
      day: day,
      dateLabel: `${day} ${new Date(year, month - 1, 1).toLocaleDateString(localeCode, { month: 'short' })}`,
      sleepHours: sleepMins != null ? parseFloat((sleepMins / 60).toFixed(1)) : null,
      awakeHours: awakeMins != null ? parseFloat((awakeMins / 60).toFixed(1)) : null
    };
  });

  const hasData = dailyReports.some(r => {
    const [y, m] = r.date.split('-');
    return parseInt(y) === year && parseInt(m) === month;
  });

  if (!hasData) {
    return (
      <div className="flex items-center justify-center h-64 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-slate-400 text-xs font-mono uppercase tracking-wider">
        {t('reports.noReportsDesc')}
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white text-slate-900 p-3 rounded-xl border border-slate-200/90 shadow-md text-xs space-y-1.5 font-sans min-w-[150px]">
          <p className="font-mono font-bold text-slate-500 border-b border-slate-100 pb-1">{data.dateLabel}</p>
          <div className="space-y-1 font-mono text-[11px]">
            <p className="font-bold text-blue-700 flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-600"></span>{t('reports.metrics.sleepDuration')}:</span>
              <span>{data.sleepHours !== null ? `${data.sleepHours} h` : '--'}</span>
            </p>
            <p className="font-bold text-amber-700 flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500"></span>{t('reports.metrics.awakeTiming')}:</span>
              <span>{data.awakeHours !== null ? `${data.awakeHours} h` : '--'}</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-3 font-sans">
      {/* Chart Legend */}
      <div className="flex items-center justify-end space-x-4 text-[10px] font-mono font-bold">
        <span className="flex items-center gap-1.5 text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-100">
          <span className="w-2 h-2 rounded-full bg-blue-600"></span>
          <span>{t('reports.metrics.sleepDuration')} (h)</span>
        </span>
        <span className="flex items-center gap-1.5 text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-100">
          <span className="w-2 h-2 rounded-full bg-amber-500"></span>
          <span>{t('reports.metrics.awakeTiming')} (h)</span>
        </span>
      </div>

      <div className="w-full h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorMonthlySleep" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25}/>
                <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01}/>
              </linearGradient>
              <linearGradient id="colorMonthlyAwake" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.18}/>
                <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.01}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
            <XAxis 
              dataKey="day" 
              tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'monospace' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis 
              tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'monospace' }}
              axisLine={false}
              tickLine={false}
              domain={[0, 24]}
              unit="h"
            />
            <Tooltip content={<CustomTooltip />} />
            <Area 
              type="monotone" 
              dataKey="awakeHours" 
              stroke="#F59E0B" 
              strokeWidth={1.8}
              strokeDasharray="3 3"
              fillOpacity={1} 
              fill="url(#colorMonthlyAwake)" 
              connectNulls
            />
            <Area 
              type="monotone" 
              dataKey="sleepHours" 
              stroke="#2563EB" 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorMonthlySleep)" 
              connectNulls
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default SleepDurationChart;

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

const SleepEfficiencyChart = ({ dailyReports = [], year, month }) => {
  const { t, i18n } = useTranslation();
  const daysInMonth = new Date(year, month, 0).getDate();
  
  const chartData = Array.from({ length: daysInMonth }, (_, idx) => {
    const day = idx + 1;
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const report = dailyReports.find(r => r.date === dateStr);
    
    const localeCode = i18n.language === 'mr' ? 'mr-IN' : i18n.language === 'hi' ? 'hi-IN' : 'en-US';

    return {
      day: day,
      dateLabel: `${day} ${new Date(year, month - 1, 1).toLocaleDateString(localeCode, { month: 'short' })}`,
      efficiency: report && report.efficiencyPct !== undefined && report.efficiencyPct !== null 
        ? Math.round(report.efficiencyPct) 
        : null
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
    if (active && payload && payload.length && payload[0].value !== null) {
      return (
        <div className="bg-white text-slate-900 p-3 rounded-xl border border-slate-200/90 shadow-md text-xs space-y-1 font-sans">
          <p className="font-mono font-bold text-slate-500">{payload[0].payload.dateLabel}</p>
          <div className="flex items-center space-x-1.5 text-teal-600 font-bold font-mono text-sm">
            <span className="w-2 h-2 rounded-full bg-teal-600"></span>
            <span>{t('reports.metrics.efficiency')}: {payload[0].value}%</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-72 font-sans">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorMonthlyEff" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0D9488" stopOpacity={0.25}/>
              <stop offset="95%" stopColor="#0D9488" stopOpacity={0.01}/>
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
            domain={[0, 100]}
            unit="%"
          />
          <Tooltip content={<CustomTooltip />} />
          <Area 
            type="monotone" 
            dataKey="efficiency" 
            stroke="#0D9488" 
            strokeWidth={2}
            fillOpacity={1} 
            fill="url(#colorMonthlyEff)" 
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default SleepEfficiencyChart;

import React from 'react';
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
  // Filter reports that belong to the selected year & month
  // and map them to day numbers (1-31)
  const daysInMonth = new Date(year, month, 0).getDate();
  
  // Create an array for all days in the month to ensure continuous X-axis
  const chartData = Array.from({ length: daysInMonth }, (_, idx) => {
    const day = idx + 1;
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const report = dailyReports.find(r => r.date === dateStr);
    
    return {
      day: day,
      dateLabel: `${day} ${new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'short' })}`,
      hours: report && report.durationMinutes 
        ? parseFloat((report.durationMinutes / 60).toFixed(1)) 
        : null // null so Recharts can handle empty days or break the line, or 0
    };
  });

  const hasData = dailyReports.some(r => {
    const [y, m] = r.date.split('-');
    return parseInt(y) === year && parseInt(m) === month;
  });

  if (!hasData) {
    return (
      <div className="flex items-center justify-center h-64 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-slate-400 text-sm font-medium">
        No daily sleep records logged for this month.
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length && payload[0].value !== null) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 shadow-xl text-xs space-y-1">
          <p className="font-bold">{payload[0].payload.dateLabel}</p>
          <p className="text-indigo-400 font-semibold">Sleep: {payload[0].value} hours</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorMonthlySleep" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0.01}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
          <XAxis 
            dataKey="day" 
            tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            domain={[0, 12]}
            unit="h"
          />
          <Tooltip content={<CustomTooltip />} />
          <Area 
            type="monotone" 
            dataKey="hours" 
            stroke="#6366f1" 
            strokeWidth={2}
            fillOpacity={1} 
            fill="url(#colorMonthlySleep)" 
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default SleepDurationChart;

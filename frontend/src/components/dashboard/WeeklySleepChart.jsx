import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { formatDate } from '../../utils/formatDate';

const WeeklySleepChart = ({ dailyReports = [] }) => {
  const { t } = useTranslation();

  // Take last 7 reports, sort chronologically, format duration to hours
  const chartData = [...dailyReports]
    .slice(-7)
    .map(report => {
      const hours = report.durationMinutes 
        ? parseFloat((report.durationMinutes / 60).toFixed(1)) 
        : 0;
      
      let label = report.date;
      try {
        const d = new Date(report.date);
        if (!isNaN(d.getTime())) {
          label = formatDate(report.date, t);
        }
      } catch (e) {
        // ignore
      }

      return {
        date: label,
        hours: hours
      };
    });

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-slate-400 text-xs font-mono">
        {t('dashboard.noWeeklyData')}
      </div>
    );
  }

  // Custom Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white text-slate-900 p-3 rounded-xl border border-slate-200/90 shadow-md text-xs space-y-1 font-sans">
          <p className="font-bold text-slate-900">{payload[0].payload.date}</p>
          <div className="flex items-center space-x-1.5 text-blue-600 font-semibold font-mono">
            <span className="w-2 h-2 rounded-full bg-blue-600"></span>
            <span>{t('reports.metrics.sleepDuration')}: {payload[0].value} {t('common.units.hours')}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-72 font-sans">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="sleepBarGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#6366F1" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
          <XAxis 
            dataKey="date" 
            tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            domain={[0, 12]}
            unit={` ${t('common.units.hrs')}`}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F8FAFC' }} />
          <Bar 
            dataKey="hours" 
            fill="url(#sleepBarGradient)" 
            radius={[6, 6, 2, 2]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default WeeklySleepChart;

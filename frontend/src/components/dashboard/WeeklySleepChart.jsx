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
          label = formatDate(report.date);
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
      <div className="flex items-center justify-center h-64 bg-neutral-50 border border-neutral-200 rounded-2xl text-neutral-400 text-xs font-mono">
        {t('dashboard.noWeeklyData')}
      </div>
    );
  }

  // Custom Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white text-neutral-900 p-2.5 rounded-xl border border-neutral-200 shadow-sm text-xs space-y-0.5 font-mono">
          <p className="font-bold text-neutral-950">{payload[0].payload.date}</p>
          <p className="text-neutral-600 font-medium">
            {t('reports.metrics.sleepDuration')}: {payload[0].value} {t('common.units.hours')}
          </p>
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
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5E5" />
          <XAxis 
            dataKey="date" 
            tick={{ fill: '#737373', fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            tick={{ fill: '#737373', fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            domain={[0, 12]}
            unit={t('common.units.hrs')}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F5F5F4' }} />
          <Bar 
            dataKey="hours" 
            fill="#0A0A0A" 
            radius={[4, 4, 0, 0]}
            maxBarSize={32}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default WeeklySleepChart;

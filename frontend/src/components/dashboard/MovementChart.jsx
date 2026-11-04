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
import { formatTime } from '../../utils/formatDate';

const MovementChart = ({ movements = [] }) => {
  const { t } = useTranslation();

  const chartData = [...movements]
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    .map(log => ({
      time: formatTime(log.timestamp),
      score: log.movementScore ? parseFloat(log.movementScore.toFixed(3)) : 0,
      type: log.movementType || t('reports.metrics.movement')
    }));

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-slate-400 text-xs font-mono uppercase tracking-wider">
        {t('common.noData')}
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white text-slate-900 p-3 rounded-xl border border-slate-200/90 shadow-md text-xs space-y-1 font-sans">
          <p className="font-mono font-bold text-slate-500">{payload[0].payload.time}</p>
          <div className="flex items-center space-x-1.5 text-indigo-600 font-bold font-mono">
            <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
            <span>{t('reports.metrics.movement')}: {payload[0].value}</span>
          </div>
          <p className="text-slate-500 capitalize text-[11px]">{payload[0].payload.type.replace('-', ' ')}</p>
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
            <linearGradient id="colorMovement" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366F1" stopOpacity={0.25}/>
              <stop offset="95%" stopColor="#6366F1" stopOpacity={0.01}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
          <XAxis 
            dataKey="time" 
            tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'monospace' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'monospace' }}
            axisLine={false}
            tickLine={false}
            domain={[0, 'auto']}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area 
            type="monotone" 
            dataKey="score" 
            stroke="#6366F1" 
            strokeWidth={2}
            fillOpacity={1} 
            fill="url(#colorMovement)" 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MovementChart;

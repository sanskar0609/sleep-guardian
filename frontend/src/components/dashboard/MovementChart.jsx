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
import { formatTime } from '../../utils/formatDate';

const MovementChart = ({ movements = [] }) => {
  // Sort and map movements
  const chartData = [...movements]
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    .map(log => ({
      time: formatTime(log.timestamp),
      score: log.movementScore ? parseFloat(log.movementScore.toFixed(3)) : 0,
      type: log.movementType || 'Body Movement'
    }));

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 border border-dashed border-gray-200 rounded-2xl text-gray-400 text-sm font-medium">
        No movement data logged during this session.
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 shadow-xl text-xs space-y-1">
          <p className="font-bold">{payload[0].payload.time}</p>
          <p className="text-rose-400 font-semibold">Movement Score: {payload[0].value}</p>
          <p className="text-slate-400 font-medium capitalize">Type: {payload[0].payload.type.replace('-', ' ')}</p>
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
            <linearGradient id="colorMovement" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.25}/>
              <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.01}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
          <XAxis 
            dataKey="time" 
            tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            domain={[0, 'auto']}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area 
            type="monotone" 
            dataKey="score" 
            stroke="#f43f5e" 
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

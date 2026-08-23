import React from 'react';

const StatCard = ({ title, value, icon: Icon, color = 'indigo' }) => {
  const colorMaps = {
    indigo: {
      bg: 'bg-indigo-50 border-indigo-100/50',
      text: 'text-indigo-600',
    },
    green: {
      bg: 'bg-emerald-50 border-emerald-100/50',
      text: 'text-emerald-600',
    },
    blue: {
      bg: 'bg-sky-50 border-sky-100/50',
      text: 'text-sky-600',
    },
    amber: {
      bg: 'bg-amber-50 border-amber-100/50',
      text: 'text-amber-600',
    },
    gray: {
      bg: 'bg-slate-50 border-slate-100/50',
      text: 'text-slate-600',
    }
  };

  const scheme = colorMaps[color] || colorMaps.indigo;

  return (
    <div className="flex items-center justify-between p-6 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300">
      <div className="space-y-2">
        <span className="text-sm font-semibold text-gray-500 tracking-wide uppercase block">
          {title}
        </span>
        <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
          {value !== undefined && value !== null ? value : 0}
        </h2>
      </div>
      <div className={`flex items-center justify-center w-12 h-12 rounded-xl border ${scheme.bg} ${scheme.text} shadow-sm`}>
        <Icon className="w-5.5 h-5.5" />
      </div>
    </div>
  );
};

export default StatCard;

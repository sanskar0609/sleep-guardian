import React from 'react';

const colorStyles = {
  blue: {
    iconBg: 'bg-blue-50 text-blue-600 border-blue-100/80',
    accent: 'bg-blue-600',
    borderHover: 'hover:border-blue-300',
    number: 'text-slate-900',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100/80',
    accent: 'bg-emerald-500',
    borderHover: 'hover:border-emerald-300',
    number: 'text-slate-900',
  },
  teal: {
    iconBg: 'bg-teal-50 text-teal-600 border-teal-100/80',
    accent: 'bg-teal-500',
    borderHover: 'hover:border-teal-300',
    number: 'text-slate-900',
  },
  indigo: {
    iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100/80',
    accent: 'bg-indigo-600',
    borderHover: 'hover:border-indigo-300',
    number: 'text-slate-900',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-600 border-amber-100/80',
    accent: 'bg-amber-500',
    borderHover: 'hover:border-amber-300',
    number: 'text-slate-900',
  },
  rose: {
    iconBg: 'bg-rose-50 text-rose-600 border-rose-100/80',
    accent: 'bg-rose-600',
    borderHover: 'hover:border-rose-300',
    number: 'text-slate-900',
  }
};

const StatCard = ({ title, value, icon: Icon, color = 'blue', trend }) => {
  const currentStyle = colorStyles[color] || colorStyles.blue;

  return (
    <div className={`relative flex items-center justify-between p-5 bg-white border border-slate-200/90 rounded-2xl ${currentStyle.borderHover} transition-all duration-200 shadow-xs hover:shadow-sm font-sans overflow-hidden group`}>
      {/* Top subtle color indicator line */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${currentStyle.accent} opacity-80`} />

      <div className="space-y-1.5 pt-1">
        <span className="text-[11px] font-bold text-slate-500 tracking-wider uppercase block">
          {title}
        </span>
        <div className="flex items-baseline space-x-2">
          <h2 className={`text-3xl font-extrabold tracking-tight font-mono ${currentStyle.number}`}>
            {value !== undefined && value !== null ? value : 0}
          </h2>
          {trend && (
            <span className="text-[11px] font-semibold text-emerald-600 font-mono">
              {trend}
            </span>
          )}
        </div>
      </div>

      <div className={`flex items-center justify-center w-12 h-12 rounded-xl border ${currentStyle.iconBg} shadow-2xs group-hover:scale-105 transition-transform duration-200`}>
        <Icon className="w-5.5 h-5.5" />
      </div>
    </div>
  );
};

export default StatCard;

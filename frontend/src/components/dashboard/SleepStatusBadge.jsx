import React from 'react';

const SleepStatusBadge = ({ status }) => {
  const normalizedStatus = String(status || 'UNKNOWN').toUpperCase();

  const configs = {
    SLEEPING: {
      dot: 'bg-emerald-500 ring-emerald-400/35',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      label: 'Sleeping'
    },
    AWAKE: {
      dot: 'bg-sky-500 ring-sky-400/35',
      badge: 'bg-sky-50 text-sky-700 border-sky-100',
      label: 'Awake'
    },
    OFFLINE: {
      dot: 'bg-slate-400 ring-slate-400/35',
      badge: 'bg-slate-50 text-slate-600 border-slate-200',
      label: 'Offline'
    },
    UNKNOWN: {
      dot: 'bg-amber-500 ring-amber-400/35',
      badge: 'bg-amber-50 text-amber-700 border-amber-100',
      label: 'Unknown'
    }
  };

  const current = configs[normalizedStatus] || configs.UNKNOWN;

  return (
    <span className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold border ${current.badge} shadow-sm`}>
      <span className={`w-2 h-2 rounded-full ring-4 ${current.dot}`}></span>
      <span>{current.label}</span>
    </span>
  );
};

export default SleepStatusBadge;

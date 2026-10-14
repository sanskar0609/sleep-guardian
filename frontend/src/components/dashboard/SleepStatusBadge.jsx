import React from 'react';

const SleepStatusBadge = ({ status }) => {
  const normalizedStatus = String(status || 'UNKNOWN').toUpperCase();

  const configs = {
    SLEEPING: {
      dot: 'bg-emerald-600',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      label: 'Sleeping'
    },
    AWAKE: {
      dot: 'bg-neutral-600',
      badge: 'bg-neutral-100 text-neutral-800 border-neutral-200',
      label: 'Awake'
    },
    OFFLINE: {
      dot: 'bg-neutral-400',
      badge: 'bg-neutral-50 text-neutral-500 border-neutral-200',
      label: 'Offline'
    },
    UNKNOWN: {
      dot: 'bg-amber-600',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      label: 'Standby'
    }
  };

  const current = configs[normalizedStatus] || configs.UNKNOWN;

  return (
    <span className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider border ${current.badge}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${current.dot}`}></span>
      <span>{current.label}</span>
    </span>
  );
};

export default SleepStatusBadge;

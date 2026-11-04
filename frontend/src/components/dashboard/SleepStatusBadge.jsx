import React from 'react';
import { useTranslation } from 'react-i18next';

const SleepStatusBadge = ({ status }) => {
  const { t } = useTranslation();
  const normalizedStatus = String(status || 'UNKNOWN').toUpperCase();

  const configs = {
    SLEEPING: {
      dot: 'bg-teal-500 animate-pulse',
      badge: 'bg-teal-50 text-teal-700 border-teal-200/90 shadow-2xs',
      label: t('common.statuses.sleeping')
    },
    AWAKE: {
      dot: 'bg-emerald-500',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/90 shadow-2xs',
      label: t('common.statuses.awake')
    },
    OFFLINE: {
      dot: 'bg-slate-400',
      badge: 'bg-slate-100 text-slate-600 border-slate-200 shadow-2xs',
      label: t('common.statuses.offline')
    },
    UNKNOWN: {
      dot: 'bg-amber-500',
      badge: 'bg-amber-50 text-amber-700 border-amber-200/90 shadow-2xs',
      label: t('common.statuses.standby')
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

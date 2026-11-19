import React from 'react';
import { useTranslation } from 'react-i18next';

export const StatusBadge = ({ type, value }) => {
  const { t } = useTranslation();
  const rawVal = (value || '').toUpperCase();

  if (type === 'severity') {
    if (rawVal === 'CRITICAL' || rawVal === 'HIGH') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
          <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-red-600 animate-pulse"></span>
          {t('common.critical', 'CRITICAL')}
        </span>
      );
    }
    if (rawVal === 'WARNING' || rawVal === 'MEDIUM') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
          <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-amber-600"></span>
          {t('common.warning', 'WARNING')}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
        <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-blue-600"></span>
        {t('common.general', 'GENERAL')}
      </span>
    );
  }

  // Status badge
  if (rawVal === 'ACTIVE') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-50 text-red-700 border border-red-200">
        {t('common.active', 'Active')}
      </span>
    );
  }
  if (rawVal === 'OPEN') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
        {t('common.open', 'Open')}
      </span>
    );
  }
  if (rawVal === 'ACKNOWLEDGED') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-50 text-yellow-800 border border-yellow-200">
        {t('common.acknowledged', 'Acknowledged')}
      </span>
    );
  }
  if (rawVal === 'RESOLVED' || rawVal === 'SOLVED') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-50 text-green-700 border border-green-200">
        {t('common.resolved', 'Resolved')}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">
      {rawVal}
    </span>
  );
};

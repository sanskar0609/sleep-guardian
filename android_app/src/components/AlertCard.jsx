import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Clock, ChevronRight, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from './StatusBadge';
import { useAlerts } from '../context/AlertContext';

export const AlertCard = ({ alert }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { acknowledge } = useAlerts();

  const isCritical = alert.severity === 'CRITICAL' || alert.threatLevel === 'CRITICAL';
  const isActive = alert.status === 'ACTIVE' || alert.status === 'OPEN';

  const formatTime = (ts) => {
    if (!ts) return t('common.justNow', 'Just now');
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return String(ts);
    }
  };

  const handleAcknowledge = async (e) => {
    e.stopPropagation();
    try {
      await acknowledge(alert.id);
    } catch (err) {
      alert('Failed: ' + err.message);
    }
  };

  const rawType = (alert.type || '').toUpperCase();
  const alertTitle = rawType
    ? t(`alerts.types.${rawType}`, alert.type ? alert.type.replace(/_/g, ' ') : t('alerts.title', 'Safety Threat Detected'))
    : alert.title || t('alerts.title', 'Safety Threat Detected');

  return (
    <div
      onClick={() => navigate(`/alerts/${alert.id}`)}
      className={`p-4 rounded-xl border transition cursor-pointer active:scale-[0.99] bg-white shadow-sm ${
        isCritical && isActive
          ? 'border-red-300 ring-1 ring-red-200'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center space-x-2">
          <StatusBadge type="severity" value={alert.severity || alert.threatLevel} />
          <StatusBadge type="status" value={alert.status} />
        </div>
        <div className="flex items-center text-xs text-slate-500 space-x-1">
          <Clock className="w-3.5 h-3.5" />
          <span>{formatTime(alert.timestamp || alert.createdAt)}</span>
        </div>
      </div>

      <div className="flex items-center justify-between mt-2">
        <div>
          <h3 className="font-semibold text-slate-900 text-sm leading-tight">
            {alertTitle}
          </h3>
          <div className="flex items-center text-xs text-slate-500 space-x-3 mt-1">
            <span className="flex items-center space-x-1">
              <Camera className="w-3.5 h-3.5 text-slate-400" />
              <span>{alert.cameraId || 'CAM-01'}</span>
            </span>
            {alert.personName && <span>• {alert.personName}</span>}
            {alert.assignedCaretakerName && (
              <span className="text-blue-600 font-medium">
                • 👤 {alert.assignedCaretakerName}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {isActive && (
            <button
              onClick={handleAcknowledge}
              className="flex items-center space-x-1 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-semibold transition active:scale-95"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t('common.ack', 'Ack')}</span>
            </button>
          )}
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </div>
      </div>
    </div>
  );
};

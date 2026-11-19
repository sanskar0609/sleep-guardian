import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Camera,
  Clock,
  User,
  ShieldAlert,
  CheckCircle,
  BellOff,
  AlertTriangle,
  Loader2,
  UserCheck,
  Shield,
  Send,
  Sliders,
  Check,
  Flame,
  Info,
} from 'lucide-react';
import { useAlerts } from '../context/AlertContext';
import { useAuth } from '../context/AuthContext';
import { alertService } from '../services/alertService';
import { StatusBadge } from '../components/StatusBadge';

export const AlertDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { alerts, acknowledge, resolve, manageAlert, isAlarmRinging, silenceAlarm } = useAlerts();

  const [alert, setAlert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Admin controls state
  const [caretakers, setCaretakers] = useState([]);
  const [selectedCaretakerId, setSelectedCaretakerId] = useState('');
  const [adminSaving, setAdminSaving] = useState(false);

  const isAdmin =
    user?.role?.toUpperCase().includes('ADMIN') ||
    user?.email?.toLowerCase().includes('admin');

  useEffect(() => {
    // Look first in context, then fetch from backend
    const existing = alerts.find((a) => a.id === id);
    if (existing) {
      setAlert(existing);
      setSelectedCaretakerId(existing.assignedCaretakerId || '');
      setLoading(false);
    } else {
      alertService
        .getAlertById(id)
        .then((data) => {
          setAlert(data);
          setSelectedCaretakerId(data.assignedCaretakerId || '');
        })
        .catch((e) => setFeedback({ type: 'error', text: e.message }))
        .finally(() => setLoading(false));
    }
  }, [id, alerts]);

  // Load caretakers for assignment if admin
  useEffect(() => {
    if (isAdmin) {
      alertService
        .getCaretakers()
        .then((list) => setCaretakers(list || []))
        .catch((err) => console.warn('Could not load caretakers:', err));
    }
  }, [isAdmin]);

  const handleAcknowledge = async () => {
    setActionLoading(true);
    setFeedback(null);
    try {
      const updated = await acknowledge(id);
      setAlert((prev) => ({ ...prev, ...updated, status: 'ACKNOWLEDGED' }));
      setFeedback({
        type: 'success',
        text: t('alertDetails.alertAcknowledgedSuccess', 'Alert acknowledged successfully!'),
      });
    } catch (e) {
      setFeedback({ type: 'error', text: e.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolve = async () => {
    setActionLoading(true);
    setFeedback(null);
    try {
      const updated = await resolve(id);
      setAlert((prev) => ({ ...prev, ...updated, status: 'RESOLVED' }));
      setFeedback({
        type: 'success',
        text: t('alertDetails.alertResolvedSuccess', 'Alert resolved successfully!'),
      });
    } catch (e) {
      setFeedback({ type: 'error', text: e.message });
    } finally {
      setActionLoading(false);
    }
  };

  // Admin: Assign Caretaker
  const handleAssignCaretaker = async () => {
    if (!selectedCaretakerId) {
      setFeedback({ type: 'error', text: 'Please select a caretaker from the list' });
      return;
    }
    const targetCaretaker = caretakers.find((c) => c.id === selectedCaretakerId);
    setAdminSaving(true);
    setFeedback(null);
    try {
      const updated = await manageAlert(id, {
        assignedCaretakerId: selectedCaretakerId,
        assignedCaretakerName: targetCaretaker ? targetCaretaker.name : 'Assigned Caretaker',
      });
      setAlert((prev) => ({ ...prev, ...updated }));
      setFeedback({
        type: 'success',
        text: `Alert assigned to ${targetCaretaker?.name || 'Caretaker'}. Push notification dispatched!`,
      });
    } catch (e) {
      setFeedback({ type: 'error', text: e.message || 'Failed to assign caretaker' });
    } finally {
      setAdminSaving(false);
    }
  };

  // Admin: Update Severity
  const handleUpdateSeverity = async (newSeverity) => {
    setAdminSaving(true);
    setFeedback(null);
    try {
      const updated = await manageAlert(id, { severity: newSeverity });
      setAlert((prev) => ({ ...prev, ...updated, severity: newSeverity }));
      if (newSeverity !== 'CRITICAL') {
        silenceAlarm();
      }
      setFeedback({
        type: 'success',
        text: `Alert severity updated to ${newSeverity}${newSeverity !== 'CRITICAL' ? ' (Buzzer silenced)' : ''}`,
      });
    } catch (e) {
      setFeedback({ type: 'error', text: e.message || 'Failed to change severity' });
    } finally {
      setAdminSaving(false);
    }
  };

  // Admin: Update Status
  const handleUpdateStatus = async (newStatus) => {
    setAdminSaving(true);
    setFeedback(null);
    try {
      const updated = await manageAlert(id, { status: newStatus });
      setAlert((prev) => ({ ...prev, ...updated, status: newStatus }));
      if (newStatus === 'RESOLVED') {
        silenceAlarm();
      }
      setFeedback({
        type: 'success',
        text: `Alert status updated to ${newStatus}${newStatus === 'RESOLVED' ? ' (Marked Solved)' : ''}`,
      });
    } catch (e) {
      setFeedback({ type: 'error', text: e.message || 'Failed to change status' });
    } finally {
      setAdminSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!alert) {
    return (
      <div className="p-6 text-center">
        <h3 className="text-base font-bold text-slate-800">
          {t('alertDetails.alertNotFound', 'Alert Not Found')}
        </h3>
        <button
          onClick={() => navigate('/alerts')}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold"
        >
          {t('alertDetails.backToAlerts', 'Back to Alerts')}
        </button>
      </div>
    );
  }

  const isCritical = alert.severity === 'CRITICAL' || alert.threatLevel === 'CRITICAL';
  const isActive = alert.status === 'ACTIVE' || alert.status === 'OPEN';

  const rawType = (alert.type || '').toUpperCase();
  const alertTitle = rawType
    ? t(`alerts.types.${rawType}`, alert.type ? alert.type.replace(/_/g, ' ') : t('alertDetails.title', 'Emergency Threat Detected'))
    : alert.title || t('alertDetails.title', 'Emergency Threat Detected');

  return (
    <div className="pb-28 px-4 pt-4 max-w-lg mx-auto space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="p-2 bg-white border border-slate-200 rounded-xl shadow-sm text-slate-600 hover:text-slate-900 active:scale-95 transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          {t('alertDetails.investigation', 'Alert Investigation')}
        </span>
        <div className="w-8" />
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Main Alert Card */}
      <div
        className={`bg-white p-5 rounded-2xl border shadow-sm ${
          isCritical && isActive ? 'border-red-300 ring-2 ring-red-100' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <StatusBadge type="severity" value={alert.severity || alert.threatLevel} />
          <StatusBadge type="status" value={alert.status} />
        </div>

        <h2 className="text-lg font-black text-slate-900 leading-snug">
          {alertTitle}
        </h2>

        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
          {alert.description ||
            alert.details ||
            alert.message ||
            'Immediate response protocol initiated. Safety monitoring system flagged abnormal event on CCTV feed.'}
        </p>

        {/* Snapshot if exists */}
        {alert.imageUrl && (
          <div className="mt-4 rounded-xl overflow-hidden border border-slate-200 bg-black aspect-video flex items-center justify-center">
            <img src={alert.imageUrl} alt="CCTV Snapshot" className="w-full h-full object-cover" />
          </div>
        )}
      </div>

      {/* Details Meta Grid */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          {t('alertDetails.telemetry', 'Surveillance Telemetry')}
        </h4>

        <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
          <span className="text-slate-500 flex items-center space-x-1.5">
            <Camera className="w-3.5 h-3.5 text-slate-400" />
            <span>{t('alertDetails.cameraId', 'Camera ID')}</span>
          </span>
          <span className="font-semibold text-slate-900">{alert.cameraId || 'CAM-01'}</span>
        </div>

        <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
          <span className="text-slate-500 flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>{t('alertDetails.detectedTime', 'Detected Time')}</span>
          </span>
          <span className="font-semibold text-slate-900">
            {alert.timestamp || alert.createdAt
              ? new Date(alert.timestamp || alert.createdAt).toLocaleString()
              : t('common.justNow', 'Just now')}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
          <span className="text-slate-500 flex items-center space-x-1.5">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span>{t('alertDetails.targetSubject', 'Target Subject')}</span>
          </span>
          <span className="font-semibold text-slate-900">{alert.personName || 'Unassigned / Caretaker'}</span>
        </div>

        <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100">
          <span className="text-slate-500 flex items-center space-x-1.5">
            <UserCheck className="w-3.5 h-3.5 text-slate-400" />
            <span>{t('alertDetails.assignedCaretaker', 'Assigned Caretaker')}</span>
          </span>
          <span className="font-semibold text-slate-900 flex items-center space-x-1">
            {alert.assignedCaretakerName ? (
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md font-bold text-[11px]">
                👤 {alert.assignedCaretakerName}
              </span>
            ) : (
              <span className="text-slate-400 italic">
                {t('alertDetails.unassigned', 'Unassigned')}
              </span>
            )}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs py-1.5">
          <span className="text-slate-500 flex items-center space-x-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
            <span>{t('alertDetails.alertUuid', 'Alert UUID')}</span>
          </span>
          <span className="font-mono text-[11px] text-slate-600">{alert.id?.slice(-8) || 'N/A'}</span>
        </div>
      </div>

      {/* ADMIN MANAGEMENT CONTROL PANEL */}
      {isAdmin && (
        <div className="bg-gradient-to-br from-indigo-50/50 to-purple-50/50 p-4 rounded-2xl border border-indigo-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <h4 className="text-xs font-black text-indigo-900 uppercase tracking-wider">
                {t('alertDetails.adminPanel', 'Admin Management Panel')}
              </h4>
            </div>
            <span className="px-2 py-0.5 bg-indigo-600 text-white text-[10px] font-bold rounded-full uppercase">
              {t('alertDetails.adminOnly', 'Admin Only')}
            </span>
          </div>

          {/* 1. Assign Caretaker */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-700 block">
              {t('alertDetails.assignToCaretaker', 'Assign Alert to Caretaker')}
            </label>
            <div className="flex space-x-2">
              <select
                value={selectedCaretakerId}
                onChange={(e) => setSelectedCaretakerId(e.target.value)}
                disabled={adminSaving}
                className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">{t('alertDetails.chooseCaretaker', '-- Choose Caretaker --')}</option>
                {caretakers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.email})
                  </option>
                ))}
              </select>
              <button
                onClick={handleAssignCaretaker}
                disabled={adminSaving || !selectedCaretakerId}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 active:scale-95 transition disabled:opacity-50 shadow-sm"
              >
                {adminSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{t('alertDetails.assignBtn', 'Assign')}</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-500">
              {t('alertDetails.assignDesc', "Assigning dispatches an instant FCM push notification to the caretaker's mobile device.")}
            </p>
          </div>

          {/* 2. Change Severity */}
          <div className="space-y-1.5 pt-1">
            <label className="text-[11px] font-bold text-slate-700 block">
              {t('alertDetails.changeSeverity', 'Change Severity Level')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleUpdateSeverity('CRITICAL')}
                disabled={adminSaving}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1 border transition ${
                  (alert.severity || '').toUpperCase() === 'CRITICAL'
                    ? 'bg-red-600 text-white border-red-600 shadow-sm shadow-red-200'
                    : 'bg-white text-red-600 border-red-200 hover:bg-red-50'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>{t('common.critical', 'Critical')}</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateSeverity('WARNING')}
                disabled={adminSaving}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1 border transition ${
                  (alert.severity || '').toUpperCase() === 'WARNING'
                    ? 'bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-200'
                    : 'bg-white text-amber-600 border-amber-200 hover:bg-amber-50'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{t('common.warning', 'Warning')}</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateSeverity('GENERAL')}
                disabled={adminSaving}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1 border transition ${
                  (alert.severity || '').toUpperCase() === 'GENERAL' ||
                  (alert.severity || '').toUpperCase() === 'INFO'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-200'
                    : 'bg-white text-blue-600 border-blue-200 hover:bg-blue-50'
                }`}
              >
                <Info className="w-3.5 h-3.5" />
                <span>{t('common.general', 'General')}</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-500">
              {t('alertDetails.severityDowngradeNote', 'Downgrading from Critical to Warning or General automatically stops the loud alarm buzzer.')}
            </p>
          </div>

          {/* 3. Change Status */}
          <div className="space-y-1.5 pt-1">
            <label className="text-[11px] font-bold text-slate-700 block">
              {t('alertDetails.changeStatus', 'Change Alert Status')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleUpdateStatus('ACTIVE')}
                disabled={adminSaving}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1 border transition ${
                  (alert.status || '').toUpperCase() === 'ACTIVE' || (alert.status || '').toUpperCase() === 'OPEN'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{t('common.active', 'Active')}</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateStatus('ACKNOWLEDGED')}
                disabled={adminSaving}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1 border transition ${
                  (alert.status || '').toUpperCase() === 'ACKNOWLEDGED'
                    ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{t('alertDetails.ack', 'Ack')}</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateStatus('RESOLVED')}
                disabled={adminSaving}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-1 border transition ${
                  (alert.status || '').toUpperCase() === 'RESOLVED' || (alert.status || '').toUpperCase() === 'SOLVED'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t('alertDetails.solved', 'Solved')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Emergency Response Actions (For Caretakers and Admins) */}
      <div className="space-y-2 pt-2">
        {isAlarmRinging && (
          <button
            onClick={silenceAlarm}
            className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md flex items-center justify-center space-x-2 active:scale-98 transition"
          >
            <BellOff className="w-4 h-4" />
            <span>{t('alertDetails.stopAlarmBtn', 'Stop Loud Alarm Buzzer')}</span>
          </button>
        )}

        {isActive && !isAdmin && (
          <button
            onClick={handleAcknowledge}
            disabled={actionLoading}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-md shadow-blue-200 flex items-center justify-center space-x-2 active:scale-98 transition disabled:opacity-75"
          >
            {actionLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle className="w-4 h-4" />
            )}
            <span>{t('alertDetails.acknowledgeBtn', 'Acknowledge Threat')}</span>
          </button>
        )}

        {alert.status === 'ACKNOWLEDGED' && !isAdmin && (
          <button
            onClick={handleResolve}
            disabled={actionLoading}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md flex items-center justify-center space-x-2 active:scale-98 transition disabled:opacity-75"
          >
            <CheckCircle className="w-4 h-4" />
            <span>{t('alertDetails.resolveBtn', 'Mark as Resolved')}</span>
          </button>
        )}
      </div>
    </div>
  );
};

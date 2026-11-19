import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ShieldAlert, CheckCircle, BellRing, RefreshCw, Send, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAlerts } from '../context/AlertContext';
import { AlertCard } from '../components/AlertCard';
import { alertService } from '../services/alertService';
import { notificationService } from '../services/notificationService';

export const Dashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { alerts, activeAlerts, criticalCount, refreshAlerts, loading, isAlarmRinging, silenceAlarm } = useAlerts();

  const [testPushLoading, setTestPushLoading] = useState(false);
  const [testPushMessage, setTestPushMessage] = useState(null);

  const acknowledgedCount = alerts.filter((a) => a.status === 'ACKNOWLEDGED').length;

  const handleSendTestPush = async () => {
    setTestPushLoading(true);
    setTestPushMessage(null);
    try {
      // Sync device token first so backend is guaranteed to have it
      await notificationService.syncDeviceToken();
      const res = await alertService.sendTestPush('EMERGENCY CRITICAL SAFETY ALERT', 'CRITICAL');
      setTestPushMessage({
        type: 'success',
        text: res.message || 'Push notification dispatched to registered mobile devices!',
      });
      // Show local notification as well to confirm immediate device feedback
      notificationService.showLocalNotification({
        title: '🚨 ' + t('dashboard.stats.critical', 'CRITICAL') + ' SAFETY ALERT',
        body: t('dashboard.testAlarmSubtitle', 'Dispatches a live high-priority FCM notification to this phone'),
        severity: 'CRITICAL',
      });
      refreshAlerts();
    } catch (err) {
      notificationService.showLocalNotification({
        title: '🚨 ' + t('dashboard.stats.critical', 'CRITICAL') + ' SAFETY ALERT (Test)',
        body: err.message || 'Local emergency notification test active',
        severity: 'CRITICAL',
      });
      setTestPushMessage({
        type: 'error',
        text: err.message || 'Failed to dispatch test notification',
      });
    } finally {
      setTestPushLoading(false);
    }
  };

  return (
    <div className="pb-24 px-4 pt-4 space-y-5 max-w-lg mx-auto">
      {/* Welcome Banner */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-900 leading-tight">
            {t('dashboard.title', 'Alert Monitor')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('dashboard.loggedInAs', 'Logged in as {{name}} ({{role}})', {
              name: user?.name || user?.email || 'Staff',
              role: user?.role
                ? t(`auth.${user.role.toLowerCase()}`, user.role)
                : t('auth.caretaker', 'Caretaker'),
            })}
          </p>
        </div>
        <button
          onClick={refreshAlerts}
          disabled={loading}
          className="p-2 text-slate-500 hover:text-blue-600 bg-white border border-slate-200 rounded-xl shadow-sm transition active:rotate-180"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-blue-600' : ''}`} />
        </button>
      </div>

      {/* Buzzer Alert Action Button */}
      {isAlarmRinging && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center animate-bounce">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-red-900">
                {t('dashboard.emergencyActive', 'Emergency Alarm Active')}
              </h4>
              <p className="text-xs text-red-700">
                {t('dashboard.caretakerResponse', 'Immediate caretaker response required')}
              </p>
            </div>
          </div>
          <button
            onClick={silenceAlarm}
            className="px-4 py-2 bg-red-600 text-white font-bold text-xs rounded-xl shadow active:scale-95 transition"
          >
            {t('dashboard.silenceBuzzer', 'Stop Buzzer')}
          </button>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* Active Alerts */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t('dashboard.stats.active', 'ACTIVE')}
            </span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{activeAlerts.length}</div>
          <span className="text-[11px] text-amber-700 font-medium">
            {t('dashboard.stats.requiringAttention', 'Requiring attention')}
          </span>
        </div>

        {/* Critical Threats */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t('dashboard.stats.critical', 'CRITICAL')}
            </span>
            <div className="p-2 bg-red-50 text-red-600 rounded-xl">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-red-600 mt-2">{criticalCount}</div>
          <span className="text-[11px] text-red-600 font-medium">
            {t('dashboard.stats.highPriority', 'High priority threats')}
          </span>
        </div>

        {/* Acknowledged */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t('dashboard.stats.acknowledged', 'ACKNOWLEDGED')}
            </span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{acknowledgedCount}</div>
          <span className="text-[11px] text-slate-500">
            {t('dashboard.stats.inResponse', 'In response progress')}
          </span>
        </div>

        {/* Total Alerts */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t('dashboard.stats.total', 'TOTAL')}
            </span>
            <div className="p-2 bg-slate-100 text-slate-600 rounded-xl">
              <BellRing className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{alerts.length}</div>
          <span className="text-[11px] text-slate-500">
            {t('dashboard.stats.recordedToday', 'Recorded today')}
          </span>
        </div>
      </div>

      {/* Quick Test Trigger Card */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-4 text-white shadow-md shadow-blue-100">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-bold text-sm">
              {t('dashboard.testAlarmTitle', 'Test Push Alarm System')}
            </h3>
            <p className="text-xs text-blue-100 mt-0.5">
              {t('dashboard.testAlarmSubtitle', 'Dispatches a live high-priority FCM notification to this phone')}
            </p>
          </div>
          <button
            onClick={handleSendTestPush}
            disabled={testPushLoading}
            className="flex items-center space-x-1 px-3 py-2 bg-white text-blue-600 font-bold rounded-xl text-xs shadow hover:bg-blue-50 active:scale-95 transition disabled:opacity-75"
          >
            {testPushLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{testPushLoading ? t('dashboard.sending', 'Sending...') : t('dashboard.testFcmBtn', 'Test FCM')}</span>
          </button>
        </div>

        {testPushMessage && (
          <div
            className={`mt-3 p-2.5 rounded-xl text-xs font-medium ${
              testPushMessage.type === 'success' ? 'bg-blue-500/30 text-white' : 'bg-red-500/40 text-red-100'
            }`}
          >
            {testPushMessage.text}
          </div>
        )}
      </div>

      {/* Recent Alerts Feed */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-slate-900 text-sm">
            {t('dashboard.recentAlerts', 'Recent Safety Alerts')}
          </h3>
          <span className="text-xs text-slate-400">
            {t('dashboard.totalCount', '{{count}} total', { count: alerts.length })}
          </span>
        </div>

        {alerts.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-300">
            <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <h4 className="font-bold text-sm text-slate-800">
              {t('dashboard.allSecure', 'All Secure')}
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              {t('dashboard.noAlerts', 'No active safety alerts. All cameras secure.')}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {alerts.slice(0, 5).map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

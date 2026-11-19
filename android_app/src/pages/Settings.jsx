import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Globe,
  Bell,
  Volume2,
  Vibrate,
  Server,
  LogOut,
  User,
  Shield,
  ChevronRight,
  Send,
  Loader2,
  CheckCircle2,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { storageService } from '../services/storageService';
import { alarmSound } from '../services/alarmSound';
import { alertService } from '../services/alertService';
import { notificationService } from '../services/notificationService';
import { environment } from '../config/environment';

export const Settings = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [currentLang, setCurrentLang] = useState('en');
  const [serverConfig, setServerConfig] = useState(null);
  const [fcmToken, setFcmToken] = useState('');
  const [testPushLoading, setTestPushLoading] = useState(false);
  const [testPushFeedback, setTestPushFeedback] = useState(null);
  const [notificationSettings, setNotificationSettings] = useState({
    pushEnabled: true,
    loudAlarm: true,
    vibration: true,
  });

  useEffect(() => {
    async function loadSettings() {
      const lang = await storageService.getLanguage();
      setCurrentLang(lang);
      const cfg = await environment.getActiveConfig();
      setServerConfig(cfg);
      const notif = await storageService.getNotificationSettings();
      setNotificationSettings(notif);
      const token = await storageService.getFcmToken();
      setFcmToken(token || '');
    }
    loadSettings();
  }, []);

  const handleLanguageChange = async (langCode) => {
    setCurrentLang(langCode);
    i18n.changeLanguage(langCode);
    await storageService.setLanguage(langCode);
  };

  const handleToggle = async (key) => {
    const updated = { ...notificationSettings, [key]: !notificationSettings[key] };
    setNotificationSettings(updated);
    await storageService.setNotificationSettings(updated);
  };

  const handleTestPush = async () => {
    setTestPushLoading(true);
    setTestPushFeedback(null);
    try {
      await notificationService.syncDeviceToken();
      const res = await alertService.sendTestPush('EMERGENCY CRITICAL SAFETY ALERT', 'CRITICAL');
      setTestPushFeedback({
        type: 'success',
        text: res.message || t('settings.testPushSuccess', 'Test notification dispatched to your phone!'),
      });
      notificationService.showLocalNotification({
        title: '🚨 ' + t('common.critical', 'CRITICAL') + ' SAFETY ALERT',
        body: t('dashboard.testAlarmSubtitle', 'Dispatches a live high-priority FCM notification to this phone'),
        severity: 'CRITICAL',
      });
    } catch (err) {
      notificationService.showLocalNotification({
        title: '🚨 ' + t('common.critical', 'CRITICAL') + ' SAFETY ALERT (Test)',
        body: err.message || 'Local emergency notification test active',
        severity: 'CRITICAL',
      });
      setTestPushFeedback({
        type: 'error',
        text: err.message || 'Failed to dispatch test notification',
      });
    } finally {
      setTestPushLoading(false);
    }
  };

  const handleLogout = async () => {
    if (window.confirm(t('auth.logoutConfirm', 'Are you sure you want to sign out?'))) {
      await logout();
      navigate('/login');
    }
  };

  return (
    <div className="pb-28 px-4 pt-4 max-w-lg mx-auto space-y-5">
      {/* Header */}
      <div>
        <h2 className="text-xl font-black text-slate-900 leading-tight">
          {t('settings.title', 'Settings')}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {t('settings.subtitle', 'Preferences, telemetry, and system configuration')}
        </p>
      </div>

      {/* User Card */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg border border-blue-100">
          <User className="w-6 h-6" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-slate-900 text-sm truncate">{user?.name || user?.email || 'Staff User'}</h3>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded-md">
            {user?.role ? t(`auth.${user.role.toLowerCase()}`, user.role) : t('auth.caretaker', 'CARETAKER')}
          </span>
        </div>
      </div>

      {/* Language Section */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
          <Globe className="w-4 h-4 text-blue-600" />
          <span>{t('settings.languageSection', 'LANGUAGE / भाषा')}</span>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          {[
            { code: 'en', label: 'English' },
            { code: 'mr', label: 'मराठी' },
            { code: 'hi', label: 'हिन्दी' },
          ].map((item) => (
            <button
              key={item.code}
              onClick={() => handleLanguageChange(item.code)}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition ${
                currentLang === item.code
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notification and Alarm Preferences */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
          <Bell className="w-4 h-4 text-blue-600" />
          <span>{t('settings.alertNotificationsSection', 'Alarm & Notification Controls')}</span>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          <div className="flex items-center justify-between py-2.5">
            <div>
              <p className="font-semibold text-slate-800">{t('settings.pushNotifications', 'Push Notifications')}</p>
              <p className="text-slate-400 text-[11px]">{t('settings.pushNotificationsDesc', 'Receive Firebase Cloud Messaging alerts')}</p>
            </div>
            <input
              type="checkbox"
              checked={notificationSettings.pushEnabled}
              onChange={() => handleToggle('pushEnabled')}
              className="w-4 h-4 text-blue-600 rounded"
            />
          </div>

          <div className="flex items-center justify-between py-2.5">
            <div>
              <p className="font-semibold text-slate-800">{t('settings.loudAlarm', 'Loud Emergency Alarm')}</p>
              <p className="text-slate-400 text-[11px]">{t('settings.loudAlarmDesc', 'Audible siren on critical threats')}</p>
            </div>
            <input
              type="checkbox"
              checked={notificationSettings.loudAlarm}
              onChange={() => handleToggle('loudAlarm')}
              className="w-4 h-4 text-blue-600 rounded"
            />
          </div>

          <div className="flex items-center justify-between py-2.5">
            <div>
              <p className="font-semibold text-slate-800">{t('settings.hapticVibration', 'Haptic Vibration')}</p>
              <p className="text-slate-400 text-[11px]">{t('settings.hapticVibrationDesc', 'Vibrate phone during alerts')}</p>
            </div>
            <input
              type="checkbox"
              checked={notificationSettings.vibration}
              onChange={() => handleToggle('vibration')}
              className="w-4 h-4 text-blue-600 rounded"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            onClick={() => alarmSound.playTestChirp()}
            className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition active:scale-98"
          >
            <Volume2 className="w-3.5 h-3.5 text-blue-600" />
            <span>{t('settings.testBuzzerBtn', 'Test Loud Buzzer Sound')}</span>
          </button>

          <button
            onClick={handleTestPush}
            disabled={testPushLoading}
            className="w-full py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-xl text-xs flex items-center justify-center space-x-1.5 transition active:scale-98 disabled:opacity-60"
          >
            {testPushLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
            ) : (
              <Send className="w-3.5 h-3.5 text-blue-600" />
            )}
            <span>{testPushLoading ? t('settings.testingPush', 'Sending test notification...') : t('settings.testPushBtn', 'Send Test Push Notification')}</span>
          </button>
        </div>

        {testPushFeedback && (
          <div
            className={`p-2.5 rounded-xl text-xs font-semibold ${
              testPushFeedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {testPushFeedback.text}
          </div>
        )}
      </div>

      {/* Device Registration Status */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
          <Smartphone className="w-4 h-4 text-blue-600" />
          <span>{t('settings.deviceInfoSection', 'Device Registration')}</span>
        </div>
        <div className="text-xs text-slate-600 space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-400">{t('settings.pushService', 'Push Service:')}</span>
            <span className="font-semibold text-emerald-600 flex items-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Firebase Cloud Messaging</span>
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">{t('settings.fcmToken', 'FCM Token:')}</span>
            <span className="font-mono text-[11px] text-slate-700">
              {fcmToken ? `${fcmToken.slice(0, 14)}...` : t('settings.tokenRegistering', 'Registering...')}
            </span>
          </div>
        </div>
      </div>

      {/* Server Configuration */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center space-x-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
          <Server className="w-4 h-4 text-blue-600" />
          <span>{t('settings.serverConfigSection', 'Backend Server')}</span>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-500">{t('settings.mode', 'Mode:')}</span>
            <span className="font-semibold text-slate-900">{serverConfig?.mode || 'LOCAL'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">{t('settings.url', 'URL:')}</span>
            <span className="font-mono text-slate-700 truncate max-w-[200px]">{serverConfig?.baseUrl}</span>
          </div>
        </div>

        <Link
          to="/server-config"
          className="w-full py-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded-xl text-xs flex items-center justify-center space-x-1 transition"
        >
          <span>{t('settings.changeServerSettings', 'Configure Server URL')}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="w-full py-3 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 font-bold rounded-xl text-xs flex items-center justify-center space-x-2 active:scale-98 transition"
      >
        <LogOut className="w-4 h-4" />
        <span>{t('auth.logout', 'Sign Out')}</span>
      </button>
    </div>
  );
};

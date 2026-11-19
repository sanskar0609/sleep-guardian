import React, { useState, useEffect } from 'react';
import { Shield, Bell, BellOff, Wifi, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAlerts } from '../context/AlertContext';
import { environment } from '../config/environment';
import { alertService } from '../services/alertService';

export const Header = () => {
  const { t } = useTranslation();
  const { isAlarmRinging, silenceAlarm } = useAlerts();
  const [serverMode, setServerMode] = useState('LOCAL');
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    async function checkServer() {
      const cfg = await environment.getActiveConfig();
      setServerMode(cfg.mode || 'LOCAL');
      const health = await alertService.probeHealth();
      setIsConnected(health.success);
    }
    checkServer();
    const timer = setInterval(checkServer, 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 pt-safe">
      <div className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-200">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 leading-tight">SleepGuardian</h1>
            <div className="flex items-center space-x-1.5 mt-0.5">
              <span
                className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}
              />
              <span className="text-[11px] font-medium text-slate-500">
                {t(`common.mode_${serverMode.toLowerCase()}`, serverMode)} • {isConnected ? t('common.online', 'Online') : t('common.offline', 'Offline')}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {isConnected ? (
            <span className="p-2 text-emerald-600 bg-emerald-50 rounded-lg">
              <Wifi className="w-4 h-4" />
            </span>
          ) : (
            <span className="p-2 text-rose-600 bg-rose-50 rounded-lg">
              <WifiOff className="w-4 h-4" />
            </span>
          )}
        </div>
      </div>

      {/* Emergency Buzzer Banner */}
      {isAlarmRinging && (
        <div className="bg-red-600 text-white px-4 py-2.5 flex items-center justify-between animate-pulse">
          <div className="flex items-center space-x-2">
            <Bell className="w-5 h-5 animate-bounce" />
            <span className="font-bold text-sm tracking-wide">
              {t('dashboard.buzzerRinging', 'CRITICAL ALARM ACTIVE!')}
            </span>
          </div>
          <button
            onClick={silenceAlarm}
            className="flex items-center space-x-1.5 bg-white text-red-600 px-3 py-1 rounded-lg text-xs font-bold shadow-md active:scale-95 transition"
          >
            <BellOff className="w-3.5 h-3.5" />
            <span>{t('dashboard.silenceBuzzer', 'SILENCE')}</span>
          </button>
        </div>
      )}
    </header>
  );
};

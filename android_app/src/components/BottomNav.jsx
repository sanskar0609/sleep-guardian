import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, AlertTriangle, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAlerts } from '../context/AlertContext';

export const BottomNav = () => {
  const { t } = useTranslation();
  const { criticalCount } = useAlerts();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 pb-safe">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto">
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center flex-1 h-full py-1 transition ${
              isActive ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-900'
            }`
          }
        >
          <LayoutDashboard className="w-5 h-5 mb-1" />
          <span className="text-[11px]">{t('common.dashboard', 'Dashboard')}</span>
        </NavLink>

        <NavLink
          to="/alerts"
          className={({ isActive }) =>
            `relative flex flex-col items-center justify-center flex-1 h-full py-1 transition ${
              isActive ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-900'
            }`
          }
        >
          <div className="relative">
            <AlertTriangle className="w-5 h-5 mb-1" />
            {criticalCount > 0 && (
              <span className="absolute -top-1 -right-2.5 bg-red-600 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center animate-pulse">
                {criticalCount > 9 ? '9+' : criticalCount}
              </span>
            )}
          </div>
          <span className="text-[11px]">{t('common.alerts', 'Alerts')}</span>
        </NavLink>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center flex-1 h-full py-1 transition ${
              isActive ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-900'
            }`
          }
        >
          <Settings className="w-5 h-5 mb-1" />
          <span className="text-[11px]">{t('settings.title', 'Settings')}</span>
        </NavLink>
      </div>
    </nav>
  );
};


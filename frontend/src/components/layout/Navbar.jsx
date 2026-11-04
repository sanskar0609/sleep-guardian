import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu, Bell, AlertTriangle, AlertOctagon, Volume2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { alertApi } from '../../api/alertApi';
import { formatDateTime, formatFullDate } from '../../utils/formatDate';
import LanguageSelector from '../common/LanguageSelector';

const Navbar = ({ onMenuToggle }) => {
  const { t } = useTranslation();
  const { user, role } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Format current date localized for UI
  const currentDate = formatFullDate(new Date());

  const fetchAlerts = useCallback(async () => {
    try {
      const response = await alertApi.getAlerts();
      if (response && response.data) {
        // Only show OPEN alerts, sorted by createdAt desc
        const openAlerts = response.data
          .filter(a => a.status === 'OPEN')
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setAlerts(openAlerts);
      }
    } catch (err) {
      console.error('Error fetching alerts in Navbar:', err);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 5000);
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleResolve = async (id, e) => {
    e.stopPropagation();
    try {
      await alertApi.updateAlertStatus(id, 'CLOSED');
      setAlerts(prev => prev.filter(item => item.id !== id));
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  const getAlertIcon = (type) => {
    const uppercaseType = type?.toUpperCase() || '';
    if (uppercaseType.includes('FALL')) {
      return {
        icon: ShieldAlert,
        bg: 'bg-purple-50 border-purple-200',
        text: 'text-purple-700 font-bold',
        badge: 'bg-purple-100 text-purple-800 border-purple-200',
        title: t('navbar.alertTypes.fall')
      };
    }
    if (uppercaseType.includes('FIGHT')) {
      return {
        icon: AlertOctagon,
        bg: 'bg-amber-50 border-amber-200',
        text: 'text-amber-800 font-bold',
        badge: 'bg-amber-100 text-amber-800 border-amber-200',
        title: t('navbar.alertTypes.fight')
      };
    }
    if (uppercaseType.includes('SHOUT')) {
      return {
        icon: Volume2,
        bg: 'bg-sky-50 border-sky-200',
        text: 'text-sky-700 font-bold',
        badge: 'bg-sky-100 text-sky-800 border-sky-200',
        title: t('navbar.alertTypes.shout')
      };
    }
    if (uppercaseType.includes('PISTOL') || uppercaseType.includes('GUN')) {
      return {
        icon: ShieldAlert,
        bg: 'bg-rose-50 border-rose-200',
        text: 'text-rose-700 font-bold',
        badge: 'bg-rose-100 text-rose-800 border-rose-200',
        title: t('navbar.alertTypes.pistol')
      };
    }
    if (uppercaseType.includes('KNIFE')) {
      return {
        icon: ShieldAlert,
        bg: 'bg-rose-50 border-rose-200',
        text: 'text-rose-700 font-bold',
        badge: 'bg-rose-100 text-rose-800 border-rose-200',
        title: t('navbar.alertTypes.knife')
      };
    }
    return {
      icon: AlertTriangle,
      bg: 'bg-blue-50 border-blue-200',
      text: 'text-blue-700',
      badge: 'bg-blue-100 text-blue-700 border-blue-200',
      title: t('navbar.alertTypes.system')
    };
  };

  const displayRole = role === 'ADMIN' ? t('common.roles.admin') : t('common.roles.caretaker');

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between w-full h-16 px-4 sm:px-6 bg-white border-b border-slate-200/80 font-sans shadow-2xs">
      {/* Mobile Toggle & Date Indicator */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onMenuToggle}
          className="p-2 text-slate-600 rounded-xl hover:bg-slate-100 md:hidden focus:outline-none transition-colors"
          aria-label={t('navbar.toggleSidebar')}
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="hidden sm:inline-flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 px-3.5 py-1.5 rounded-full border border-slate-200/90 shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{currentDate}</span>
        </span>
      </div>

      {/* User Actions & Language Selector */}
      <div className="flex items-center space-x-3 sm:space-x-4 relative" ref={dropdownRef}>
        {/* Language Selector */}
        <LanguageSelector />

        {/* Notifications button */}
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="p-2 text-slate-500 rounded-xl hover:bg-slate-100 hover:text-slate-900 relative transition-colors duration-150"
          aria-label={t('navbar.viewNotifications')}
        >
          <Bell className="w-5 h-5" />
          {alerts.length > 0 && (
            <span className="absolute top-1 right-1 min-w-4 h-4 px-1 bg-rose-600 text-[10px] font-bold text-white rounded-full flex items-center justify-center shadow-xs animate-pulse">
              {alerts.length}
            </span>
          )}
        </button>

        {/* Dropdown Menu */}
        {dropdownOpen && (
          <div className="absolute right-0 top-12 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
            <div className="px-4 py-3 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider">{t('navbar.threatAlerts')} ({alerts.length})</span>
              {alerts.length > 0 && (
                <span className="text-[10px] bg-rose-500 text-white px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider shadow-xs animate-pulse">
                  {t('navbar.active')}
                </span>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
              {alerts.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 border border-emerald-100">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <p className="font-bold text-sm text-slate-800">{t('navbar.allClear')}</p>
                  <p className="text-xs text-slate-400 mt-1">{t('navbar.noThreatAlerts')}</p>
                </div>
              ) : (
                alerts.map((alert) => {
                  const config = getAlertIcon(alert.type);
                  const Icon = config.icon;
                  return (
                    <div key={alert.id} className="p-4 hover:bg-slate-50/80 transition-colors flex space-x-3 items-start">
                      <div className={`p-2 rounded-xl border ${config.bg} ${config.text}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 tracking-tight uppercase">
                            {config.title}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {formatDateTime(alert.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 font-medium leading-relaxed">
                          {alert.message}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-[10px] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-slate-600 font-mono font-bold uppercase tracking-wider">
                            {t('navbar.cam')}: {alert.cameraId || 'N/A'}
                          </span>
                          <button
                            onClick={(e) => handleResolve(alert.id, e)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-colors flex items-center space-x-1 shadow-2xs"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t('navbar.resolve')}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        <div className="w-px h-6 bg-slate-200"></div>

        {/* User Card */}
        <div className="flex items-center space-x-2.5">
          <div className="text-right hidden xs:block">
            <p className="text-xs font-bold text-slate-900 leading-tight">
              {user?.name || t('navbar.operator')}
            </p>
            <p className="text-[10px] font-semibold tracking-wider text-blue-600 uppercase leading-none mt-0.5">
              {displayRole}
            </p>
          </div>
          <div className="flex items-center justify-center w-8.5 h-8.5 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs shadow-sm ring-2 ring-blue-500/20">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

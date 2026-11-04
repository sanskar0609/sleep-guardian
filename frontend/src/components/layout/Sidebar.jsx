import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Users,
  Video,
  FileText,
  User,
  LogOut,
  X,
  ShieldAlert,
  ActivitySquare,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import LanguageSelector from '../common/LanguageSelector';

const Sidebar = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const { logout, role } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
    if (onClose) onClose();
  };

  const monitoringItems = [
    { name: t('nav.dashboard'), path: '/dashboard', icon: LayoutDashboard },
    { name: t('nav.liveCamera'), path: '/live', icon: ActivitySquare },
    { name: t('nav.cameras'), path: '/cameras', icon: Video },
    { name: t('nav.safetyAlerts'), path: '/safety', icon: ShieldAlert },
  ];

  const managementItems = [
    { name: t('nav.residents'), path: '/residents', icon: Users },
    { name: t('nav.reports'), path: '/reports', icon: FileText },
    { name: t('nav.profile'), path: '/profile', icon: User },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-slate-800 w-64 border-r border-slate-200/80 font-sans shadow-xs">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/80 bg-white">
        <div className="flex items-center space-x-3">
          {/* Logo badge with primary blue to indigo gradient */}
          <div className="w-9 h-9 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl text-white flex items-center justify-center font-black text-sm tracking-tighter shadow-sm shadow-blue-500/25">
            SG
          </div>
          <div>
            <h1 className="font-extrabold text-sm tracking-tight text-slate-900 leading-tight">
              {t('common.appName')}
            </h1>
            <p className="text-[10px] text-blue-600 font-semibold uppercase tracking-wider">
              {t('common.platform')}
            </p>
          </div>
        </div>
        {/* Mobile close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="md:hidden text-slate-400 hover:text-slate-900 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3.5 py-4 space-y-6 overflow-y-auto">
        {/* Monitoring Group */}
        <div className="space-y-1">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {t('nav.navigation')}
          </div>
          {monitoringItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => onClose && onClose()}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 group ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold shadow-xs ring-1 ring-blue-100'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-4.5 h-4.5 flex-shrink-0 transition-colors ${
                      isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
                    }`} />
                    <span>{item.name}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* Management Group */}
        <div className="space-y-1">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Clinical & Facility
          </div>
          {managementItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => onClose && onClose()}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 group ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold shadow-xs ring-1 ring-blue-100'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-4.5 h-4.5 flex-shrink-0 transition-colors ${
                      isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
                    }`} />
                    <span>{item.name}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Footer Info & Mobile Language Switcher */}
      <div className="p-3.5 border-t border-slate-200/80 bg-slate-50/60 space-y-2.5">
        <div className="flex md:hidden items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-xl shadow-2xs">
          <span className="text-xs font-medium text-slate-600">{t('common.language')}</span>
          <LanguageSelector />
        </div>

        <div className="px-3.5 py-2.5 bg-white border border-slate-200/90 rounded-xl shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{t('nav.authenticatedRole')}</p>
            {role === 'ADMIN' ? (
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            ) : (
              <UserCheck className="w-3.5 h-3.5 text-teal-600" />
            )}
          </div>
          <p className="text-xs font-bold text-slate-800 truncate mt-0.5">
            {role === 'ADMIN' ? t('common.roles.admin') : t('common.roles.caretaker')}
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center space-x-2.5 w-full px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 transition-colors"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <span>{t('nav.signOut')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop permanent sidebar */}
      <aside className="hidden md:flex md:flex-shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile drawer backdrop */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-300"
          onClick={onClose}
        />
      )}

      {/* Mobile drawer container */}
      <aside
        className={`md:hidden fixed inset-y-0 left-0 z-50 transform ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } transition-transform duration-300 ease-in-out`}
      >
        {sidebarContent}
      </aside>
    </>
  );
};

export default Sidebar;

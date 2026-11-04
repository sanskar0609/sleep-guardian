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
  ActivitySquare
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

  const navItems = [
    { name: t('nav.dashboard'), path: '/dashboard', icon: LayoutDashboard },
    { name: t('nav.residents'), path: '/residents', icon: Users },
    { name: t('nav.cameras'), path: '/cameras', icon: Video },
    { name: t('nav.liveCamera'), path: '/live', icon: ActivitySquare },
    { name: t('nav.reports'), path: '/reports', icon: FileText },
    { name: t('nav.safetyAlerts'), path: '/safety', icon: ShieldAlert },
    { name: t('nav.profile'), path: '/profile', icon: User },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-neutral-900 w-64 border-r border-neutral-200 font-sans">
      {/* Brand Header */}
      <div className="flex items-center justify-between p-5 border-b border-neutral-200 bg-white">
        <div className="flex items-center space-x-3">
          {/* Logo badge matching MEGA reference */}
          <div className="w-8 h-8 bg-black rounded-lg text-white flex items-center justify-center font-black text-xs tracking-tighter">
            SG
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight text-neutral-900">{t('common.appName')}</h1>
            <p className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider">{t('common.platform')}</p>
          </div>
        </div>
        {/* Mobile close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="md:hidden text-neutral-400 hover:text-neutral-900 p-1 rounded-md hover:bg-neutral-100"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
          {t('nav.navigation')}
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => onClose && onClose()}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 ${
                  isActive
                    ? 'bg-neutral-900 text-white shadow-xs font-semibold'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                }`
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info & Mobile Language Switcher */}
      <div className="p-4 border-t border-neutral-200 bg-neutral-50/50 space-y-2.5">
        <div className="flex md:hidden items-center justify-between px-3 py-2 bg-white border border-neutral-200 rounded-xl">
          <span className="text-xs font-medium text-neutral-500">{t('common.language')}</span>
          <LanguageSelector />
        </div>

        <div className="px-3 py-2 bg-white border border-neutral-200 rounded-xl">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">{t('nav.authenticatedRole')}</p>
          <p className="text-xs font-bold text-neutral-800 truncate mt-0.5">
            {role === 'ADMIN' ? t('common.roles.admin') : t('common.roles.caretaker')}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center space-x-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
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
          className="md:hidden fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300"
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

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Video,
  FileText,
  User,
  LogOut,
  Moon,
  X,
  ShieldAlert,
  ActivitySquare
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const Sidebar = ({ isOpen, onClose }) => {
  const { logout, role } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
    if (onClose) onClose();
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Residents', path: '/residents', icon: Users },
    { name: 'Cameras', path: '/cameras', icon: Video },
    { name: 'Live Camera', path: '/live', icon: ActivitySquare },
    { name: 'Reports', path: '/reports', icon: FileText },
    { name: 'Safety Alerts', path: '/safety', icon: ShieldAlert },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#102a43] text-slate-100 w-64 shadow-xl border-r border-[#243b53]">
      {/* Brand Header */}
      <div className="flex items-center justify-between p-6 border-b border-[#243b53] bg-[#0b1f33]">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-teal-600 rounded-lg text-white shadow-md shadow-teal-950/20">
            <Moon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight tracking-tight">SleepGuardian</h1>
            <span className="text-[10px] text-teal-300 font-semibold tracking-wider uppercase">AI Monitor</span>
          </div>
        </div>
        {/* Mobile close button */}
        {onClose && (
          <button
            onClick={onClose}
            className="md:hidden text-slate-400 hover:text-white p-1 rounded-md hover:bg-[#243b53]"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              onClick={() => onClose && onClose()}
              className={({ isActive }) =>
                `flex items-center space-x-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${isActive
                  ? 'bg-teal-600 text-white shadow-lg shadow-teal-950/25'
                  : 'text-slate-400 hover:bg-[#243b53]/70 hover:text-slate-100'
                }`
              }
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-[#243b53] bg-[#0b1f33]/50">
        <div className="px-4 py-2 mb-4 bg-[#243b53]/60 rounded-lg">
          <p className="text-xs text-slate-500 font-medium">Logged in as</p>
          <p className="text-sm font-semibold text-slate-300 truncate">
            {role === 'ADMIN' ? 'Administrator' : 'Caretaker'}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center space-x-3.5 w-full px-4 py-3 rounded-xl font-medium text-sm text-rose-300 hover:bg-rose-950/20 hover:text-rose-200 transition-all duration-200"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <span>Logout</span>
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
        className={`md:hidden fixed inset-y-0 left-0 z-50 transform ${isOpen ? 'translate-x-0' : '-translate-x-full'
          } transition-transform duration-300 ease-in-out`}
      >
        {sidebarContent}
      </aside>
    </>
  );
};

export default Sidebar;

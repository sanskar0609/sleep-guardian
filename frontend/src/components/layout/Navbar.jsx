import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Menu, User, Bell, AlertTriangle, AlertOctagon, Volume2, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { alertApi } from '../../api/alertApi';
import { formatDateTime } from '../../utils/formatDate';

const Navbar = ({ onMenuToggle }) => {
  const { user, role } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Format current date in Kolkata timezone for UI
  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Kolkata'
  });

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
    const interval = setInterval(fetchAlerts, 5000); // Check every 5s for rapid alerts response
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
      // Update local state immediately
      setAlerts(prev => prev.filter(item => item.id !== id));
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  const getAlertIcon = (type) => {
    switch (type?.toUpperCase()) {
      case 'FALL':
        return {
          icon: ShieldAlert,
          bg: 'bg-neutral-100 border-neutral-200',
          text: 'text-neutral-900 font-bold',
          badge: 'bg-red-50 text-red-700 border-red-200',
          title: 'Fall Detected'
        };
      case 'FIGHT':
        return {
          icon: AlertOctagon,
          bg: 'bg-neutral-100 border-neutral-200',
          text: 'text-neutral-900 font-bold',
          badge: 'bg-neutral-900 text-white border-neutral-900',
          title: 'Altercation'
        };
      case 'SHOUT':
        return {
          icon: Volume2,
          bg: 'bg-neutral-100 border-neutral-200',
          text: 'text-neutral-900 font-bold',
          badge: 'bg-amber-50 text-amber-800 border-amber-200',
          title: 'Audio Distress'
        };
      default:
        return {
          icon: AlertTriangle,
          bg: 'bg-neutral-100 border-neutral-200',
          text: 'text-neutral-700',
          badge: 'bg-neutral-100 text-neutral-700 border-neutral-200',
          title: 'System Alert'
        };
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between w-full h-16 px-6 bg-white border-b border-neutral-200 font-sans">
      {/* Mobile Toggle & Date Indicator */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onMenuToggle}
          className="p-2 text-neutral-600 rounded-lg hover:bg-neutral-100 md:hidden focus:outline-none"
          aria-label="Toggle sidebar menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 bg-neutral-50 px-3 py-1.5 rounded-full border border-neutral-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>{currentDate}</span>
        </span>
      </div>

      {/* User Actions */}
      <div className="flex items-center space-x-4 relative" ref={dropdownRef}>
        {/* Notifications button */}
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="p-2 text-neutral-500 rounded-lg hover:bg-neutral-100 hover:text-neutral-900 relative transition-colors duration-150"
          aria-label="View notifications"
        >
          <Bell className="w-4.5 h-4.5" />
          {alerts.length > 0 && (
            <span className="absolute top-1 right-1 min-w-4 h-4 px-1 bg-black text-[9px] font-bold text-white rounded-full flex items-center justify-center">
              {alerts.length}
            </span>
          )}
        </button>

        {/* Dropdown Menu */}
        {dropdownOpen && (
          <div className="absolute right-0 top-12 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-neutral-200 overflow-hidden z-50">
            <div className="px-4 py-3 bg-neutral-900 text-white flex items-center justify-between">
              <span className="font-bold text-xs uppercase tracking-wider">Threat Alerts ({alerts.length})</span>
              {alerts.length > 0 && (
                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                  Active
                </span>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-neutral-100">
              {alerts.length === 0 ? (
                <div className="p-8 text-center text-neutral-500">
                  <CheckCircle2 className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                  <p className="font-semibold text-sm text-neutral-800">All Clear</p>
                  <p className="text-xs text-neutral-400 mt-1">No active threat alerts in the system.</p>
                </div>
              ) : (
                alerts.map((alert) => {
                  const config = getAlertIcon(alert.type);
                  const Icon = config.icon;
                  return (
                    <div key={alert.id} className="p-4 hover:bg-neutral-50 transition-colors flex space-x-3 items-start">
                      <div className={`p-2 rounded-xl border ${config.bg} ${config.text}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-neutral-900 tracking-tight uppercase">
                            {config.title}
                          </span>
                          <span className="text-[10px] text-neutral-400 font-mono">
                            {formatDateTime(alert.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-600 mt-1 font-medium leading-relaxed">
                          {alert.message}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-[9px] bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded text-neutral-600 font-mono font-bold uppercase tracking-wider">
                            Cam: {alert.cameraId || 'N/A'}
                          </span>
                          <button
                            onClick={(e) => handleResolve(alert.id, e)}
                            className="bg-neutral-900 hover:bg-black text-white text-[10px] font-bold px-2.5 py-1 rounded-lg transition-colors flex items-center space-x-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Resolve</span>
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

        <div className="w-px h-5 bg-neutral-200"></div>

        {/* User Card */}
        <div className="flex items-center space-x-2.5">
          <div className="text-right hidden xs:block">
            <p className="text-xs font-bold text-neutral-900 leading-tight">
              {user?.name || 'Administrator'}
            </p>
            <p className="text-[10px] font-bold tracking-wider text-neutral-400 uppercase leading-none mt-0.5">
              {role}
            </p>
          </div>
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-neutral-900 text-white font-bold text-xs">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

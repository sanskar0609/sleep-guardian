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
          bg: 'bg-red-50 border-red-200',
          text: 'text-red-600 font-extrabold animate-bounce',
          title: 'Fall Detected'
        };
      case 'FIGHT':
        return {
          icon: AlertOctagon,
          bg: 'bg-rose-100 border-rose-300',
          text: 'text-rose-700 font-extrabold',
          title: 'Fight / Violence'
        };
      case 'SHOUT':
        return {
          icon: Volume2,
          bg: 'bg-amber-50 border-amber-200',
          text: 'text-amber-600 font-bold',
          title: 'Vocal Shout / Distress'
        };
      default:
        return {
          icon: AlertTriangle,
          bg: 'bg-gray-50 border-gray-200',
          text: 'text-gray-600',
          title: 'System Alert'
        };
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between w-full h-16 px-6 bg-white border-b border-gray-100 shadow-sm font-sans">
      {/* Mobile Toggle & Search */}
      <div className="flex items-center space-x-4">
        <button
          onClick={onMenuToggle}
          className="p-2 text-gray-500 rounded-lg hover:bg-gray-100 md:hidden focus:outline-none"
          aria-label="Toggle sidebar menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="hidden sm:block text-xs font-semibold text-gray-500 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100">
          {currentDate}
        </span>
      </div>

      {/* User Actions */}
      <div className="flex items-center space-x-4 relative" ref={dropdownRef}>
        {/* Notifications button */}
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="p-2 text-gray-400 rounded-lg hover:bg-gray-50 hover:text-gray-600 relative transition-colors duration-200"
          aria-label="View notifications"
        >
          <Bell className="w-5 h-5" />
          {alerts.length > 0 && (
            <>
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-600 text-[10px] font-bold text-white rounded-full flex items-center justify-center ring-2 ring-white">
                {alerts.length}
              </span>
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-600 rounded-full animate-ping opacity-75"></span>
            </>
          )}
        </button>

        {/* Dropdown Menu */}
        {dropdownOpen && (
          <div className="absolute right-0 top-12 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
            <div className="px-4 py-3 bg-gradient-to-r from-red-500 to-rose-600 text-white flex items-center justify-between">
              <span className="font-bold text-sm tracking-wide">Threat Alerts ({alerts.length})</span>
              {alerts.length > 0 && <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold uppercase">Emergency</span>}
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-gray-50">
              {alerts.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <p className="font-semibold text-sm">All Clear</p>
                  <p className="text-xs text-gray-400 mt-1">No active threat alerts in the system.</p>
                </div>
              ) : (
                alerts.map((alert) => {
                  const config = getAlertIcon(alert.type);
                  const Icon = config.icon;
                  return (
                    <div key={alert.id} className="p-4 hover:bg-gray-50/50 transition-colors flex space-x-3 items-start">
                      <div className={`p-2 rounded-xl border ${config.bg} ${config.text}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-gray-800 tracking-tight uppercase">
                            {config.title}
                          </span>
                          <span className="text-[10px] text-gray-400 font-medium">
                            {formatDateTime(alert.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1 font-medium leading-relaxed">
                          {alert.message}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-[9px] bg-gray-100 px-1.5 py-0.5 rounded text-gray-500 font-bold uppercase tracking-wider">
                            Cam: {alert.cameraId || 'N/A'}
                          </span>
                          <button
                            onClick={(e) => handleResolve(alert.id, e)}
                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-100 text-[10px] font-bold px-2.5 py-1 rounded-lg transition-colors flex items-center space-x-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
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

        <div className="w-px h-6 bg-gray-100"></div>

        {/* User Card */}
        <div className="flex items-center space-x-3">
          <div className="text-right hidden xs:block">
            <p className="text-sm font-semibold text-gray-900 leading-tight">
              {user?.name || 'Administrator'}
            </p>
            <p className="text-[10px] font-bold tracking-wider text-indigo-600 uppercase leading-none mt-0.5">
              {role}
            </p>
          </div>
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600">
            <User className="w-4.5 h-4.5" />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

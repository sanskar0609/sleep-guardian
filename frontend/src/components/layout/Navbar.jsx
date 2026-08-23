import React from 'react';
import { Menu, User, Bell } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const Navbar = ({ onMenuToggle }) => {
  const { user, role } = useAuth();
  
  // Format current date in Kolkata timezone for UI
  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Kolkata'
  });

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between w-full h-16 px-6 bg-white border-b border-gray-100 shadow-sm">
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
      <div className="flex items-center space-x-4">
        {/* Notifications mock button */}
        <button 
          className="p-2 text-gray-400 rounded-lg hover:bg-gray-50 hover:text-gray-600 relative transition-colors duration-200"
          aria-label="View notifications"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-indigo-600 rounded-full ring-2 ring-white"></span>
        </button>
        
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

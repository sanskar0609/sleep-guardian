import React from 'react';

const Loading = ({ fullPage, size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-6 h-6 border-2',
    md: 'w-10 h-10 border-4',
    lg: 'w-16 h-16 border-4',
  };

  const containerClasses = fullPage 
    ? 'flex items-center justify-center min-h-screen bg-gray-50' 
    : 'flex items-center justify-center p-8';

  return (
    <div className={containerClasses}>
      <div className="flex flex-col items-center space-y-4">
        <div className={`animate-spin rounded-full border-indigo-200 border-t-indigo-600 ${sizeClasses[size]}`}></div>
        {fullPage && <p className="text-gray-500 font-medium animate-pulse">Loading SleepGuardian...</p>}
      </div>
    </div>
  );
};

export default Loading;

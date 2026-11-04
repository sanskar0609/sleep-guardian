import React from 'react';
import { useTranslation } from 'react-i18next';

const Loading = ({ fullPage, size = 'md' }) => {
  const { t } = useTranslation();

  const sizeClasses = {
    sm: 'w-5 h-5 border-2',
    md: 'w-8 h-8 border-2',
    lg: 'w-12 h-12 border-3',
  };

  const containerClasses = fullPage 
    ? 'flex items-center justify-center min-h-screen bg-[#FAFAF9]' 
    : 'flex items-center justify-center p-8';

  return (
    <div className={containerClasses}>
      <div className="flex flex-col items-center space-y-3 font-sans">
        <div className={`animate-spin rounded-full border-neutral-200 border-t-black ${sizeClasses[size]}`}></div>
        {fullPage && <p className="text-neutral-400 font-mono text-xs uppercase tracking-wider animate-pulse">{t('common.initializing')}</p>}
      </div>
    </div>
  );
};

export default Loading;

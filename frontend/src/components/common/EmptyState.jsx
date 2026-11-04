import React from 'react';
import { useTranslation } from 'react-i18next';
import { Inbox } from 'lucide-react';

const EmptyState = ({ 
  title, 
  description, 
  icon: Icon = Inbox,
  actionButton 
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center p-10 bg-white border border-slate-200/80 rounded-2xl shadow-xs text-center max-w-md mx-auto my-8 font-sans">
      <div className="flex items-center justify-center w-12 h-12 bg-blue-50 border border-blue-200/60 rounded-xl text-blue-600 mb-4 shadow-2xs">
        <Icon className="w-5 h-5 text-blue-600" />
      </div>
      <h3 className="text-sm font-bold text-slate-900 mb-1.5 font-mono uppercase tracking-wide">
        {title || t('common.noData')}
      </h3>
      <p className="text-xs text-slate-500 leading-relaxed mb-5">
        {description || t('common.noDataDesc')}
      </p>
      {actionButton && (
        <div className="flex justify-center">
          {actionButton}
        </div>
      )}
    </div>
  );
};

export default EmptyState;

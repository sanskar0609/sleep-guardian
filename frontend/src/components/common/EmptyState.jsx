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
    <div className="flex flex-col items-center justify-center p-10 bg-white border border-neutral-200 rounded-2xl shadow-2xs text-center max-w-md mx-auto my-8 font-sans">
      <div className="flex items-center justify-center w-12 h-12 bg-neutral-100 border border-neutral-200 rounded-xl text-neutral-800 mb-4">
        <Icon className="w-5 h-5 text-neutral-800" />
      </div>
      <h3 className="text-sm font-bold text-neutral-900 mb-1.5 font-mono uppercase tracking-wide">
        {title || t('common.noData')}
      </h3>
      <p className="text-xs text-neutral-500 leading-relaxed mb-5">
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

import React from 'react';
import { Inbox } from 'lucide-react';

const EmptyState = ({ 
  title = "No data found", 
  description = "There is currently no information to show in this view.", 
  icon: Icon = Inbox,
  actionButton 
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 bg-white border border-gray-100 rounded-2xl shadow-sm text-center max-w-md mx-auto my-8">
      <div className="flex items-center justify-center w-14 h-14 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-600 mb-5 animate-pulse">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-500 leading-relaxed mb-6">{description}</p>
      {actionButton && (
        <div className="flex justify-center">
          {actionButton}
        </div>
      )}
    </div>
  );
};

export default EmptyState;

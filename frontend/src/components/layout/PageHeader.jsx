import React from 'react';

const PageHeader = ({ title, description, children }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 mb-6 border-b border-gray-100 space-y-4 sm:space-y-0">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-gray-500 leading-relaxed">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex items-center space-x-3 flex-shrink-0">
          {children}
        </div>
      )}
    </div>
  );
};

export default PageHeader;

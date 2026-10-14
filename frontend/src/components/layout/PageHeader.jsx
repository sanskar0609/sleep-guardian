import React from 'react';

const PageHeader = ({ title, description, category, children }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between pb-6 mb-8 border-b border-neutral-200 gap-4">
      <div>
        {category && (
          <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 mb-1">
            {category}
          </p>
        )}
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-neutral-900">{title}</h1>
        {description && (
          <p className="mt-1 text-xs md:text-sm text-neutral-500 max-w-2xl leading-relaxed">{description}</p>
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

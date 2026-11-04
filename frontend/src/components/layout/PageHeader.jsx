import React from 'react';

const PageHeader = ({ title, description, category, children }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between pb-6 mb-8 border-b border-slate-200/80 gap-4 font-sans">
      <div>
        {category && (
          <div className="mb-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-100 shadow-2xs">
              {category}
            </span>
          </div>
        )}
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">{title}</h1>
        {description && (
          <p className="mt-1 text-xs md:text-sm text-slate-500 max-w-2xl leading-relaxed">{description}</p>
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

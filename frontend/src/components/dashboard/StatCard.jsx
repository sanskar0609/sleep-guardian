import React from 'react';

const StatCard = ({ title, value, icon: Icon }) => {
  return (
    <div className="flex items-center justify-between p-5 bg-white border border-neutral-200 rounded-2xl hover:border-neutral-400 transition-colors shadow-xs">
      <div className="space-y-1.5">
        <span className="text-[10px] font-bold text-neutral-400 tracking-widest uppercase block">
          {title}
        </span>
        <h2 className="text-3xl font-extrabold text-neutral-950 tracking-tight font-mono">
          {value !== undefined && value !== null ? value : 0}
        </h2>
      </div>
      <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200 text-neutral-800">
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
};

export default StatCard;

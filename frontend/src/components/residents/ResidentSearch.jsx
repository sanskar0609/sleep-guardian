import React from 'react';
import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';

const ResidentSearch = ({ value, onChange }) => {
  const { t } = useTranslation();

  return (
    <div className="relative flex-1 min-w-[220px]">
      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
        <Search className="h-4 w-4 text-neutral-400" />
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('residents.searchPlaceholder')}
        className="block w-full pl-10 pr-9 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs placeholder-neutral-400 text-neutral-900 focus:outline-none focus:border-black transition"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-900 focus:outline-none"
          aria-label="Clear search input"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};

export default ResidentSearch;

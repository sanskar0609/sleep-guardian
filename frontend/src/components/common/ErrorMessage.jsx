import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';

const ErrorMessage = ({ message, onRetry }) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center p-8 bg-white border border-slate-200/80 rounded-2xl max-w-md mx-auto my-8 shadow-xs text-center font-sans">
      <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/70 flex items-center justify-center text-rose-600 mb-4 shadow-2xs">
        <AlertCircle className="w-5 h-5 text-rose-600" />
      </div>
      <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider font-mono mb-1.5">{t('common.systemNotice')}</h3>
      <p className="text-slate-500 text-xs leading-relaxed mb-5">{message || t('common.error')}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-xs"
        >
          {t('common.retry')}
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;

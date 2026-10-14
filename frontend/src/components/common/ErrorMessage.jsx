import React from 'react';
import { AlertCircle } from 'lucide-react';

const ErrorMessage = ({ message, onRetry }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-white border border-neutral-200 rounded-2xl max-w-md mx-auto my-8 shadow-2xs text-center font-sans">
      <div className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-800 mb-4">
        <AlertCircle className="w-5 h-5 text-neutral-900" />
      </div>
      <h3 className="text-sm font-bold text-neutral-900 uppercase tracking-wider font-mono mb-1.5">System Notice</h3>
      <p className="text-neutral-500 text-xs leading-relaxed mb-5">{message || "An unexpected error occurred during processing."}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-5 py-2.5 bg-black hover:bg-neutral-800 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition shadow-2xs"
        >
          Retry Connection
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;

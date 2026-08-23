import React from 'react';
import { AlertCircle } from 'lucide-react';

const ErrorMessage = ({ message, onRetry }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-red-50 border border-red-100 rounded-xl max-w-lg mx-auto my-8">
      <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
      <h3 className="text-lg font-semibold text-red-950 mb-2">Error Occurred</h3>
      <p className="text-red-700 text-center text-sm mb-6">{message || "An unexpected error occurred."}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg text-sm transition-colors shadow-sm"
        >
          Try Again
        </button>
      )}
    </div>
  );
};

export default ErrorMessage;

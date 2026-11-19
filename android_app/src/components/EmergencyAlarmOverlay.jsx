import React, { useState, useEffect } from 'react';
import { BellOff, BellRing, VolumeX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { alarmSound } from '../services/alarmSound';

export const EmergencyAlarmOverlay = () => {
  const { t } = useTranslation();
  const [isRinging, setIsRinging] = useState(false);

  useEffect(() => {
    const unsub = alarmSound.subscribe((active) => {
      setIsRinging(active);
    });
    return unsub;
  }, []);

  if (!isRinging) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-50 pt-safe px-4 pb-2 bg-gradient-to-b from-red-900/90 to-transparent pointer-events-none">
      <div className="max-w-md mx-auto pointer-events-auto bg-red-600 text-white rounded-2xl shadow-2xl p-4 border-2 border-white/50 animate-pulse flex flex-col space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white text-red-600 flex items-center justify-center font-black animate-bounce shadow">
              <BellRing className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-sm uppercase tracking-wide">
                {t('dashboard.emergencyActive', 'Emergency Alarm Active')}
              </h3>
              <p className="text-xs text-red-100">
                {t('dashboard.caretakerResponse', 'Critical threat detected on CCTV')}
              </p>
            </div>
          </div>
        </div>

        {/* Big Stop Buzzer Button */}
        <button
          onClick={() => alarmSound.stopAlarm()}
          className="w-full py-3.5 bg-white hover:bg-red-50 text-red-700 font-black rounded-xl text-sm shadow-lg flex items-center justify-center space-x-2 active:scale-95 transition"
        >
          <BellOff className="w-5 h-5 text-red-600" />
          <span className="text-base tracking-wide uppercase">
            {t('dashboard.silenceBuzzer', 'STOP BUZZER NOW')}
          </span>
        </button>
      </div>

      {/* Floating Action Button (bottom right fallback) */}
      <div className="fixed bottom-20 right-4 z-50 pointer-events-auto">
        <button
          onClick={() => alarmSound.stopAlarm()}
          className="flex items-center space-x-2 bg-red-600 text-white px-4 py-3 rounded-full shadow-2xl border-2 border-white animate-bounce active:scale-95"
        >
          <VolumeX className="w-5 h-5" />
          <span className="font-black text-xs uppercase">
            {t('dashboard.silenceBuzzer', 'STOP ALARM')}
          </span>
        </button>
      </div>
    </div>
  );
};

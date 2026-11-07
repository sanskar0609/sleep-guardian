import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { alertService } from '../services/alertService';
import { alarmSound } from '../services/alarmSound';
import { storageService } from '../services/storageService';
import { useAuth } from './AuthContext';

const AlertContext = createContext(null);

export const AlertProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isAlarmRinging, setIsAlarmRinging] = useState(false);
  const alertedIdsRef = useRef(new Set());

  useEffect(() => {
    const unsub = alarmSound.subscribe((ringing) => {
      setIsAlarmRinging(ringing);
    });
    return unsub;
  }, []);

  const refreshAlerts = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await alertService.getAllAlerts();
      setAlerts(data);

      // Check for unacknowledged critical alerts to sound in-app alarm
      const settings = await storageService.getNotificationSettings();
      const criticalUnacked = data.filter(
        (a) =>
          (a.severity === 'CRITICAL' || a.threatLevel === 'CRITICAL') &&
          a.status === 'ACTIVE' &&
          !alertedIdsRef.current.has(a.id)
      );

      if (criticalUnacked.length > 0 && settings.loudAlarm) {
        criticalUnacked.forEach((a) => alertedIdsRef.current.add(a.id));
        alarmSound.startAlarm();
        setIsAlarmRinging(true);
      }
    } catch (e) {
      console.warn('Failed to refresh alerts:', e);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      setLoading(true);
      refreshAlerts().finally(() => setLoading(false));

      // Periodic polling for alerts
      const timer = setInterval(() => {
        refreshAlerts();
      }, 10000);

      return () => clearInterval(timer);
    } else {
      setAlerts([]);
      alarmSound.stopAlarm();
      setIsAlarmRinging(false);
    }
  }, [isAuthenticated, refreshAlerts]);

  const silenceAlarm = () => {
    alarmSound.stopAlarm();
    setIsAlarmRinging(false);
  };

  const acknowledge = async (id) => {
    const updated = await alertService.acknowledgeAlert(id);
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, ...updated, status: 'ACKNOWLEDGED' } : a)));
    silenceAlarm();
    return updated;
  };

  const resolve = async (id) => {
    const updated = await alertService.resolveAlert(id);
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, ...updated, status: 'RESOLVED' } : a)));
    silenceAlarm();
    return updated;
  };

  const manageAlert = async (id, payload) => {
    const updated = await alertService.manageAlert(id, payload);
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, ...updated } : a)));
    if (updated.severity !== 'CRITICAL' || updated.status === 'RESOLVED') {
      silenceAlarm();
    }
    return updated;
  };

  const activeAlerts = alerts.filter((a) => a.status === 'ACTIVE');
  const criticalCount = alerts.filter(
    (a) => (a.severity === 'CRITICAL' || a.threatLevel === 'CRITICAL') && a.status === 'ACTIVE'
  ).length;

  return (
    <AlertContext.Provider
      value={{
        alerts,
        activeAlerts,
        criticalCount,
        loading,
        isAlarmRinging,
        refreshAlerts,
        silenceAlarm,
        acknowledge,
        resolve,
        manageAlert,
      }}
    >
      {children}
    </AlertContext.Provider>
  );
};

export const useAlerts = () => {
  const ctx = useContext(AlertContext);
  if (!ctx) throw new Error('useAlerts must be used within AlertProvider');
  return ctx;
};


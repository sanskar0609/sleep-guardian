import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { alertService } from '../services/alertService';
import { alarmSound } from '../services/alarmSound';
import { storageService } from '../services/storageService';
import { notificationService } from '../services/notificationService';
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

      // Check for unacknowledged critical alerts (both 'ACTIVE' and 'OPEN' statuses)
      const settings = await storageService.getNotificationSettings();
      const criticalUnacked = data.filter(
        (a) =>
          (a.severity === 'CRITICAL' || a.threatLevel === 'CRITICAL') &&
          (a.status === 'ACTIVE' || a.status === 'OPEN') &&
          !alertedIdsRef.current.has(a.id)
      );

      if (criticalUnacked.length > 0) {
        criticalUnacked.forEach((a) => {
          alertedIdsRef.current.add(a.id);
          // Show local heads-up notification on mobile device
          notificationService.showLocalNotification({
            title: `🚨 ${a.type ? a.type.replace(/_/g, ' ') : 'CRITICAL SAFETY THREAT'}`,
            body: a.description || a.message || `Critical threat detected on camera ${a.cameraId || 'CAM-01'}`,
            severity: 'CRITICAL',
            alertId: a.id,
          });
        });

        if (settings.loudAlarm) {
          alarmSound.startAlarm();
          setIsAlarmRinging(true);
        }
      }
    } catch (e) {
      console.warn('Failed to refresh alerts:', e);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      setLoading(true);
      refreshAlerts().finally(() => setLoading(false));

      // Periodic polling for alerts every 8 seconds
      const timer = setInterval(() => {
        refreshAlerts();
      }, 8000);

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

  const activeAlerts = alerts.filter((a) => a.status === 'ACTIVE' || a.status === 'OPEN');
  const criticalCount = alerts.filter(
    (a) => (a.severity === 'CRITICAL' || a.threatLevel === 'CRITICAL') && (a.status === 'ACTIVE' || a.status === 'OPEN')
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

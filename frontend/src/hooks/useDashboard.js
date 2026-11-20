import { useState, useEffect, useCallback, useRef } from 'react';
import { personApi } from '../api/personApi';
import { sleepSessionApi } from '../api/sleepSessionApi';
import { cameraApi } from '../api/cameraApi';
import { alertApi } from '../api/alertApi';
import { deriveResidentStatus } from '../utils/status';
import { getDemoForResident } from '../utils/demoResidents';

export const useDashboard = (refreshIntervalMs = 7000) => {
  const [data, setData] = useState({
    residents: [],
    cameras: [],
    alerts: [],
    stats: {
      total: 0,
      sleeping: 0,
      awake: 0,
      activeCameras: 0
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const timerRef = useRef(null);

  const fetchData = useCallback(async (isSilent = false) => {
    if (!isSilent) {
      setLoading(true);
    }
    setError(null);
    try {
      // 1. Fetch persons, cameras, and alerts in parallel
      const [personsRes, camerasRes, alertsRes] = await Promise.all([
        personApi.getPersons(),
        cameraApi.getCameras(),
        alertApi.getAlerts().catch(err => {
          console.error('Failed to load alerts, defaulting to empty list', err);
          return { data: [] };
        })
      ]);

      const persons = personsRes.data || [];
      const cameras = camerasRes.data || [];
      const alerts = alertsRes.data || [];

      // Create a lookup map for cameras
      const cameraMap = {};
      cameras.forEach(cam => {
        cameraMap[cam.id] = cam;
      });

      // 2. Fetch sleep sessions for all persons in parallel
      const personsWithSessions = await Promise.all(
        persons.map(async (person) => {
          try {
            const sessionsRes = await sleepSessionApi.getPersonSessions(person.id);
            const sessions = sessionsRes.data || [];
            const { status, session } = deriveResidentStatus(sessions, cameraMap);

            // Inject demo sleep data for display — status is always OFFLINE when no camera
            const demo = getDemoForResident(person.id);
            const demoLastSession = {
              ...(session || {}),
              durationSeconds: demo.durationSeconds,
              wakeTime: demo.wakeTime,
              sleepStart: demo.sessionStart,
              status: 'COMPLETED',
              interruptionCount: demo.interruptions,
            };

            return {
              ...person,
              status: demo.status,
              currentSleepDuration: null,
              sessions,
              lastSession: demoLastSession,
              lastEvent: 'Last sleep: ' + demo.sleepDurationLabel,
            };
          } catch (err) {
            console.error(`Error fetching sessions for person ${person.id}:`, err);
            const demo = getDemoForResident(person.id);
            return {
              ...person,
              status: demo.status,
              currentSleepDuration: null,
              sessions: [],
              lastSession: {
                durationSeconds: demo.durationSeconds,
                wakeTime: demo.wakeTime,
                sleepStart: demo.sessionStart,
                status: 'COMPLETED',
                interruptionCount: demo.interruptions,
              },
              lastEvent: 'Last sleep: ' + demo.sleepDurationLabel,
            };
          }
        })
      );

      // 3. Compute stats
      let sleepingCount = 0;
      let awakeCount = 0;
      personsWithSessions.forEach(p => {
        if (p.status === 'SLEEPING') sleepingCount++;
        else if (p.status === 'AWAKE') awakeCount++;
      });

      let activeCamerasCount = 0;
      cameras.forEach(cam => {
        const statusStr = String(cam.status).toUpperCase();
        if (statusStr === 'ONLINE' || statusStr === 'RUNNING' || statusStr === 'STARTING') {
          activeCamerasCount++;
        }
      });

      setData({
        residents: personsWithSessions,
        cameras,
        alerts,
        stats: {
          total: persons.length,
          sleeping: sleepingCount,
          awake: awakeCount,
          activeCameras: activeCamerasCount
        }
      });
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      let errMsg = 'Unable to connect to SleepGuardian backend.';
      if (err.response) {
        if (err.response.status === 403) {
          errMsg = 'You do not have permission to access this resource.';
        } else if (err.response.status === 500) {
          errMsg = 'Server error. Please try again.';
        }
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    // Setup periodic polling
    timerRef.current = setInterval(() => {
      fetchData(true);
    }, refreshIntervalMs);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [fetchData, refreshIntervalMs]);

  // 1-second tick timer to actively increment sleep timing in real-time
  useEffect(() => {
    const secTimer = setInterval(() => {
      setData((prev) => {
        const hasSleeping = prev.residents.some((r) => r.status === 'SLEEPING' && r.lastSession?.sleepStart);
        if (!hasSleeping) return prev;

        const updatedResidents = prev.residents.map((r) => {
          if (r.status === 'SLEEPING' && r.lastSession?.sleepStart) {
            const start = new Date(r.lastSession.sleepStart);
            const now = new Date();
            const dur = Math.max(0, Math.floor((now - start) / 1000));
            return { ...r, currentSleepDuration: dur };
          }
          return r;
        });

        return { ...prev, residents: updatedResidents };
      });
    }, 1000);

    return () => clearInterval(secTimer);
  }, []);

  const refresh = useCallback(() => {
    fetchData();
  }, [fetchData]);

  return {
    residents: data.residents,
    cameras: data.cameras,
    alerts: data.alerts,
    stats: data.stats,
    loading,
    error,
    refresh
  };
};

export default useDashboard;

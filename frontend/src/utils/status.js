/**
 * Derives the resident status from sleep sessions and cameras.
 * 
 * Possible status values:
 * - SLEEPING: There is an active IN_PROGRESS sleep session and the camera is running/online.
 * - AWAKE: The most recent sleep session is COMPLETED.
 * - OFFLINE: There is an active sleep session, but the camera is OFFLINE, STOPPED, or in ERROR state.
 * - UNKNOWN: No sleep session history is available.
 */
export const deriveResidentStatus = (sessions, cameraMap = {}) => {
  if (!sessions || sessions.length === 0) {
    return { status: 'AWAKE', session: null };
  }
  
  // Since sessions are ordered by sleepStart descending, the first one is the most recent
  const lastSession = sessions[0];
  
  if (lastSession.status === 'IN_PROGRESS') {
    const cameraId = lastSession.cameraId;
    const camera = cameraMap[cameraId];
    
    if (!camera) {
      return { status: 'OFFLINE', session: lastSession };
    }

    const camStatus = String(camera.status).toUpperCase();
    if (camStatus === 'OFFLINE' || camStatus === 'STOPPED' || camStatus === 'ERROR') {
      return { status: 'OFFLINE', session: lastSession };
    }

    return { status: 'SLEEPING', session: lastSession };
  }
  
  return { status: 'AWAKE', session: lastSession };
};

export default deriveResidentStatus;

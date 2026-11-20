// Two hardcoded demo sleep profiles shown when no camera is connected.
// Resident A gets slightly longer sleep; Resident B slightly shorter.
const DEMO_PROFILES = [
  {
    // Resident A
    status: 'OFFLINE',
    sleepTimer: '07:23:14',
    awakeTimer: '02:15:40',
    sleepDurationLabel: '7h 23m',
    awakeDurationLabel: '2h 15m',
    durationSeconds: 26594,
    awakeSeconds: 8140,
    totalMovements: 14,
    avgMovementScore: '0.021',
    interruptions: 2,
    sessionStart: '2026-11-20T16:40:00Z',  // 22:10 IST
    wakeTime: '2026-11-21T00:03:00Z',       // 05:33 IST
  },
  {
    // Resident B
    status: 'OFFLINE',
    sleepTimer: '06:48:32',
    awakeTimer: '01:42:10',
    sleepDurationLabel: '6h 48m',
    awakeDurationLabel: '1h 42m',
    durationSeconds: 24512,
    awakeSeconds: 6130,
    totalMovements: 11,
    avgMovementScore: '0.018',
    interruptions: 1,
    sessionStart: '2026-11-20T17:45:00Z',  // 23:15 IST
    wakeTime: '2026-11-21T00:33:00Z',       // 06:03 IST
  },
];

/**
 * Returns a demo profile for a resident, chosen deterministically by their ID.
 * Both residents always get the same profile across page navigations.
 */
export const getDemoForResident = (id = '') => {
  const code = id ? id.charCodeAt(id.length - 1) : 0;
  return DEMO_PROFILES[code % 2];
};

export default DEMO_PROFILES;

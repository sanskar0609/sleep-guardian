import { describe, it, expect } from 'vitest';
import { deriveResidentStatus } from '../../utils/status';

const makeSession = (status, cameraId = 'cam-001') => ({
  id: 'sess-1',
  status,
  cameraId,
  sleepStart: '2026-11-20T00:00:00Z',
});

describe('deriveResidentStatus', () => {
  it('returns AWAKE with null session when no sessions exist', () => {
    const result = deriveResidentStatus([]);
    expect(result.status).toBe('AWAKE');
    expect(result.session).toBeNull();
  });

  it('returns AWAKE with null session for null/undefined input', () => {
    expect(deriveResidentStatus(null).status).toBe('AWAKE');
    expect(deriveResidentStatus(undefined).status).toBe('AWAKE');
  });

  it('returns SLEEPING when most recent session is IN_PROGRESS and camera is online', () => {
    const sessions = [makeSession('IN_PROGRESS')];
    const cameraMap = { 'cam-001': { status: 'RUNNING' } };
    const result = deriveResidentStatus(sessions, cameraMap);
    expect(result.status).toBe('SLEEPING');
    expect(result.session).toEqual(sessions[0]);
  });

  it('returns SLEEPING when camera is not in cameraMap (assume online)', () => {
    const sessions = [makeSession('IN_PROGRESS')];
    const result = deriveResidentStatus(sessions, {});
    expect(result.status).toBe('SLEEPING');
  });

  it('returns OFFLINE when session is IN_PROGRESS but camera is OFFLINE', () => {
    const sessions = [makeSession('IN_PROGRESS')];
    const cameraMap = { 'cam-001': { status: 'OFFLINE' } };
    const result = deriveResidentStatus(sessions, cameraMap);
    expect(result.status).toBe('OFFLINE');
  });

  it('returns OFFLINE when session is IN_PROGRESS but camera is STOPPED', () => {
    const sessions = [makeSession('IN_PROGRESS')];
    const cameraMap = { 'cam-001': { status: 'STOPPED' } };
    expect(deriveResidentStatus(sessions, cameraMap).status).toBe('OFFLINE');
  });

  it('returns OFFLINE when session is IN_PROGRESS but camera is in ERROR state', () => {
    const sessions = [makeSession('IN_PROGRESS')];
    const cameraMap = { 'cam-001': { status: 'ERROR' } };
    expect(deriveResidentStatus(sessions, cameraMap).status).toBe('OFFLINE');
  });

  it('is case-insensitive for camera status', () => {
    const sessions = [makeSession('IN_PROGRESS')];
    const cameraMap = { 'cam-001': { status: 'offline' } };
    expect(deriveResidentStatus(sessions, cameraMap).status).toBe('OFFLINE');
  });

  it('returns AWAKE when most recent session is COMPLETED', () => {
    const sessions = [makeSession('COMPLETED')];
    const cameraMap = { 'cam-001': { status: 'OFFLINE' } };
    const result = deriveResidentStatus(sessions, cameraMap);
    expect(result.status).toBe('AWAKE');
    expect(result.session).toEqual(sessions[0]);
  });

  it('uses the first (most recent) session when multiple sessions exist', () => {
    // Most recent is COMPLETED; older was IN_PROGRESS
    const sessions = [makeSession('COMPLETED'), makeSession('IN_PROGRESS')];
    expect(deriveResidentStatus(sessions, {}).status).toBe('AWAKE');
  });

  it('returns SLEEPING for IN_PROGRESS with running camera even if older sessions exist', () => {
    const sessions = [makeSession('IN_PROGRESS'), makeSession('COMPLETED')];
    const cameraMap = { 'cam-001': { status: 'RUNNING' } };
    expect(deriveResidentStatus(sessions, cameraMap).status).toBe('SLEEPING');
  });
});

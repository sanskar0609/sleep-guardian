import { describe, it, expect } from 'vitest';
import { formatDuration } from '../../utils/formatDuration';

// Stub translation function: returns 'h' and 'm' as units
const t = (key) => ({ 'common.units.hrs': 'h', 'common.units.mins': 'm' }[key] ?? key);

describe('formatDuration', () => {
  describe('minutes input (unit="m")', () => {
    it('formats zero minutes', () => {
      expect(formatDuration(0, 'm', t)).toBe('0m');
    });

    it('formats negative values as zero', () => {
      expect(formatDuration(-5, 'm', t)).toBe('0m');
    });

    it('formats minutes only when less than 60', () => {
      expect(formatDuration(45, 'm', t)).toBe('45m');
    });

    it('formats exactly 60 minutes as 1h 0m', () => {
      expect(formatDuration(60, 'm', t)).toBe('1h 0m');
    });

    it('formats hours and minutes correctly', () => {
      expect(formatDuration(90, 'm', t)).toBe('1h 30m');
    });

    it('formats 7h 42m sleep session correctly', () => {
      expect(formatDuration(462, 'm', t)).toBe('7h 42m');
    });

    it('handles undefined gracefully', () => {
      expect(formatDuration(undefined, 'm', t)).toBe('0m');
    });

    it('handles null gracefully', () => {
      expect(formatDuration(null, 'm', t)).toBe('0m');
    });

    it('handles NaN gracefully', () => {
      expect(formatDuration(NaN, 'm', t)).toBe('0m');
    });
  });

  describe('seconds input (unit="s")', () => {
    it('converts seconds to minutes correctly', () => {
      expect(formatDuration(3600, 's', t)).toBe('1h 0m');
    });

    it('formats 25 minutes worth of seconds', () => {
      expect(formatDuration(1500, 's', t)).toBe('25m');
    });

    it('rounds seconds to nearest minute', () => {
      // 89 seconds rounds to 1 minute (1.48... -> 1)
      expect(formatDuration(89, 's', t)).toBe('1m');
    });

    it('handles zero seconds', () => {
      expect(formatDuration(0, 's', t)).toBe('0m');
    });
  });
});

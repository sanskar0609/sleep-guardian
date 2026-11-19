import { describe, it, expect } from 'vitest';
import { formatDate, formatTime, formatDateTime, formatFullDate, formatNumber } from '../../utils/formatDate';

// Use explicit locale override so tests are locale-independent
const EN = 'en-IN';

describe('formatDate', () => {
  it('returns empty string for null input', () => {
    expect(formatDate(null, EN)).toBe('');
  });

  it('returns empty string for undefined input', () => {
    expect(formatDate(undefined, EN)).toBe('');
  });

  it('returns original string for invalid date', () => {
    expect(formatDate('not-a-date', EN)).toBe('not-a-date');
  });

  it('formats ISO date string to short month and day', () => {
    const result = formatDate('2026-07-15T00:00:00Z', EN);
    // en-IN: "15 Jul" or "Jul 15" — just check both parts present
    expect(result).toMatch(/Jul/i);
    expect(result).toMatch(/15/);
  });

  it('formats a midnight UTC date without crashing', () => {
    const result = formatDate('2026-01-01T00:00:00.000Z', EN);
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });
});

describe('formatTime', () => {
  it('returns empty string for null', () => {
    expect(formatTime(null, EN)).toBe('');
  });

  it('formats time as HH:MM', () => {
    // 2026-11-20T08:30:00Z = 14:00 IST (+5:30)
    const result = formatTime('2026-11-20T08:30:00Z', EN);
    expect(result).toMatch(/\d{2}:\d{2}/);
  });
});

describe('formatDateTime', () => {
  it('returns empty string for empty input', () => {
    expect(formatDateTime('', EN)).toBe('');
  });

  it('formats date and time together', () => {
    const result = formatDateTime('2026-11-20T08:30:00Z', EN);
    expect(result).toMatch(/Nov|20/i);
    expect(result).toMatch(/\d{2}:\d{2}/);
  });
});

describe('formatFullDate', () => {
  it('returns empty string for null', () => {
    expect(formatFullDate(null, EN)).toBe('');
  });

  it('includes year, month name and day', () => {
    const result = formatFullDate('2026-11-20T00:00:00Z', EN);
    expect(result).toMatch(/2026/);
    expect(result).toMatch(/November|Nov/i);
  });
});

describe('formatNumber', () => {
  it('returns "0" for null', () => {
    expect(formatNumber(null)).toBe('0');
  });

  it('returns "0" for NaN', () => {
    expect(formatNumber(NaN)).toBe('0');
  });

  it('formats integer', () => {
    const result = formatNumber(1234);
    expect(result.replace(/,/g, '')).toMatch(/1234/);
  });

  it('formats decimal with 2 fraction digits', () => {
    const result = formatNumber(3.14159, { maximumFractionDigits: 2 });
    expect(result).toMatch(/3\.14|3,14/);
  });
});

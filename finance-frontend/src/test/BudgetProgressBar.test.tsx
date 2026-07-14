import { describe, it, expect } from 'vitest';

function getProgressColor(status: 'OK' | 'WARNING' | 'OVER') {
  if (status === 'OVER') return 'bg-rust';
  if (status === 'WARNING') return 'bg-gold';
  return 'bg-emerald';
}

function getStatus(actual: number, limit: number): 'OK' | 'WARNING' | 'OVER' {
  const pct = limit > 0 ? (actual / limit) * 100 : 0;
  if (pct >= 100) return 'OVER';
  if (pct >= 80) return 'WARNING';
  return 'OK';
}

function getPercentage(actual: number, limit: number): number {
  return limit > 0 ? Math.min((actual / limit) * 100, 100) : 0;
}

describe('Budget percentage math', () => {
  it('calculates 0% when actual is 0', () => {
    expect(getPercentage(0, 500)).toBe(0);
  });

  it('calculates 50% correctly', () => {
    expect(getPercentage(250, 500)).toBe(50);
  });

  it('caps at 100% even when over', () => {
    expect(getPercentage(750, 500)).toBe(100);
  });

  it('handles zero limit without dividing by zero', () => {
    expect(getPercentage(100, 0)).toBe(0);
  });
});

describe('Budget status determination', () => {
  it('returns OK for spending under 80%', () => {
    expect(getStatus(300, 500)).toBe('OK');
  });

  it('returns WARNING at exactly 80%', () => {
    expect(getStatus(400, 500)).toBe('WARNING');
  });

  it('returns WARNING between 80% and 100%', () => {
    expect(getStatus(450, 500)).toBe('WARNING');
  });

  it('returns OVER at exactly 100%', () => {
    expect(getStatus(500, 500)).toBe('OVER');
  });

  it('returns OVER when exceeded', () => {
    expect(getStatus(600, 500)).toBe('OVER');
  });
});

describe('Progress bar color', () => {
  it('uses emerald for OK status', () => {
    expect(getProgressColor('OK')).toBe('bg-emerald');
  });

  it('uses gold for WARNING status', () => {
    expect(getProgressColor('WARNING')).toBe('bg-gold');
  });

  it('uses rust for OVER status', () => {
    expect(getProgressColor('OVER')).toBe('bg-rust');
  });
});

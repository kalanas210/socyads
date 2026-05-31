import { describe, it, expect } from 'vitest';
import { applyPoints, canSpend, replayLedger, InsufficientPointsError } from './points';

describe('applyPoints', () => {
  it('earns points', () => {
    expect(applyPoints(0, 50).balanceAfter).toBe(50);
    expect(applyPoints(50, 500).balanceAfter).toBe(550);
  });
  it('spends points', () => {
    expect(applyPoints(550, -120).balanceAfter).toBe(430);
  });
  it('cannot overspend (never negative)', () => {
    expect(() => applyPoints(100, -101)).toThrow(InsufficientPointsError);
  });
  it('allows spending exactly to zero', () => {
    expect(applyPoints(100, -100).balanceAfter).toBe(0);
  });
  it('requires integers', () => {
    expect(() => applyPoints(10, -0.5)).toThrow();
  });
});

describe('canSpend', () => {
  it('true when affordable', () => {
    expect(canSpend(200, 120)).toBe(true);
    expect(canSpend(120, 120)).toBe(true);
  });
  it('false when not', () => {
    expect(canSpend(100, 120)).toBe(false);
    expect(canSpend(100, -5)).toBe(false);
  });
});

describe('replayLedger', () => {
  it('verifies a consistent ledger', () => {
    const entries = [
      { delta: 50, balanceAfter: 50 },
      { delta: 500, balanceAfter: 550 },
      { delta: -120, balanceAfter: 430 },
    ];
    expect(replayLedger(entries)).toBe(430);
  });
  it('detects a tampered balanceAfter', () => {
    const entries = [
      { delta: 50, balanceAfter: 50 },
      { delta: 500, balanceAfter: 999 },
    ];
    expect(() => replayLedger(entries)).toThrow(/inconsistency/);
  });
  it('detects an impossible overspend', () => {
    const entries = [
      { delta: 50, balanceAfter: 50 },
      { delta: -80, balanceAfter: -30 },
    ];
    expect(() => replayLedger(entries)).toThrow(InsufficientPointsError);
  });
});

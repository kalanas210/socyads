import { describe, it, expect } from 'vitest';
import { VerificationTier } from '@prisma/client';
import { publicFollowerCheck, resolveTier, tierRank } from './verification';

describe('publicFollowerCheck', () => {
  it('passes when within tolerance', () => {
    const r = publicFollowerCheck(100_000, 90_000, 35);
    expect(r.passed).toBe(true);
    expect(r.inconclusive).toBe(false);
  });
  it('passes exactly at the tolerance boundary', () => {
    // claimed 135k vs fetched 100k => 35% deviation
    expect(publicFollowerCheck(135_000, 100_000, 35).passed).toBe(true);
  });
  it('fails a gross overclaim', () => {
    const r = publicFollowerCheck(1_000_000, 10_000, 35);
    expect(r.passed).toBe(false);
    expect(r.ratio).toBeCloseTo(100);
  });
  it('is inconclusive when no public count could be fetched', () => {
    const r = publicFollowerCheck(50_000, null, 35);
    expect(r.passed).toBe(false);
    expect(r.inconclusive).toBe(true);
  });
});

describe('resolveTier', () => {
  it('API beats everything', () => {
    expect(resolveTier({ apiVerified: true, liveConfirmed: false, publicCheckPassed: false })).toBe(
      VerificationTier.API_VERIFIED,
    );
  });
  it('live + public-check => LIVE_VERIFIED', () => {
    expect(resolveTier({ liveConfirmed: true, publicCheckPassed: true })).toBe(
      VerificationTier.LIVE_VERIFIED,
    );
  });
  it('live without public-check stays self-reported', () => {
    expect(resolveTier({ liveConfirmed: true, publicCheckPassed: false })).toBe(
      VerificationTier.SELF_REPORTED,
    );
  });
  it('nothing => self-reported', () => {
    expect(resolveTier({})).toBe(VerificationTier.SELF_REPORTED);
  });
});

describe('tierRank', () => {
  it('orders API > Live > Self', () => {
    expect(tierRank(VerificationTier.API_VERIFIED)).toBeGreaterThan(
      tierRank(VerificationTier.LIVE_VERIFIED),
    );
    expect(tierRank(VerificationTier.LIVE_VERIFIED)).toBeGreaterThan(
      tierRank(VerificationTier.SELF_REPORTED),
    );
  });
});

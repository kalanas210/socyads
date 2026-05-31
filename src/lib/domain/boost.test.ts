import { describe, it, expect } from 'vitest';
import { rankWithBoosts, type BoostCandidate } from './boost';

const opts = { relevanceFloor: 0.15, promotedSlots: 3 };

describe('rankWithBoosts', () => {
  it('promotes boosted gigs above floor, capped at slot count, sorted by relevance', () => {
    const candidates: BoostCandidate[] = [
      { gigId: 'a', relevance: 0.9, hasActiveBoost: false },
      { gigId: 'b', relevance: 0.5, hasActiveBoost: true },
      { gigId: 'c', relevance: 0.7, hasActiveBoost: true },
      { gigId: 'd', relevance: 0.3, hasActiveBoost: true },
      { gigId: 'e', relevance: 0.6, hasActiveBoost: true },
    ];
    const ranked = rankWithBoosts(candidates, opts);
    const promoted = ranked.filter((r) => r.promoted).map((r) => r.gigId);
    // top-3 boosted by relevance: c(0.7), e(0.6), b(0.5)
    expect(promoted).toEqual(['c', 'e', 'b']);
    // organic keeps a (highest) then the leftover boosted d
    const organic = ranked.filter((r) => !r.promoted).map((r) => r.gigId);
    expect(organic).toEqual(['a', 'd']);
  });

  it('does not promote a boosted gig below the relevance floor', () => {
    const candidates: BoostCandidate[] = [
      { gigId: 'x', relevance: 0.05, hasActiveBoost: true },
      { gigId: 'y', relevance: 0.8, hasActiveBoost: false },
    ];
    const ranked = rankWithBoosts(candidates, opts);
    expect(ranked.find((r) => r.gigId === 'x')?.promoted).toBe(false);
    // pure relevance order since nothing qualifies for promotion
    expect(ranked.map((r) => r.gigId)).toEqual(['y', 'x']);
  });

  it('falls back to pure relevance ordering with no boosts', () => {
    const candidates: BoostCandidate[] = [
      { gigId: 'p', relevance: 0.2, hasActiveBoost: false },
      { gigId: 'q', relevance: 0.9, hasActiveBoost: false },
    ];
    const ranked = rankWithBoosts(candidates, opts);
    expect(ranked.map((r) => r.gigId)).toEqual(['q', 'p']);
    expect(ranked.every((r) => !r.promoted)).toBe(true);
  });
});

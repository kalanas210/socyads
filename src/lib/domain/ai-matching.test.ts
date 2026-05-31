import { describe, it, expect } from 'vitest';
import { applyIntentFilters, type MatchableGig } from './ai-matching';

const gigs: MatchableGig[] = [
  { gigId: 'yt-cheap', platform: 'YOUTUBE', category: 'Sports', minPriceCents: 5000, relevance: 0.8, hasActiveBoost: false },
  { gigId: 'yt-pricey', platform: 'YOUTUBE', category: 'Sports', minPriceCents: 50_000, relevance: 0.9, hasActiveBoost: false },
  { gigId: 'ig-mid', platform: 'INSTAGRAM', category: 'Lifestyle', minPriceCents: 12_000, relevance: 0.7, hasActiveBoost: true },
];

describe('applyIntentFilters', () => {
  it('filters by platform', () => {
    const r = applyIntentFilters(gigs, { platform: 'YOUTUBE' });
    expect(r.map((g) => g.gigId)).toEqual(['yt-cheap', 'yt-pricey']);
  });
  it('filters by max budget', () => {
    const r = applyIntentFilters(gigs, { maxBudgetCents: 15_000 });
    expect(r.map((g) => g.gigId)).toEqual(['yt-cheap', 'ig-mid']);
  });
  it('filters by category case-insensitively', () => {
    const r = applyIntentFilters(gigs, { category: 'sports' });
    expect(r).toHaveLength(2);
  });
  it('combines filters', () => {
    const r = applyIntentFilters(gigs, { platform: 'YOUTUBE', maxBudgetCents: 10_000 });
    expect(r.map((g) => g.gigId)).toEqual(['yt-cheap']);
  });
  it('no intent returns everything', () => {
    expect(applyIntentFilters(gigs, {})).toHaveLength(3);
  });
});

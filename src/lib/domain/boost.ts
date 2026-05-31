/**
 * Boost / promoted-slot ranking (pure). Sellers spend points to promote a gig,
 * but paid placement must respect a relevance floor so it can't surface
 * irrelevant gigs, and the number of promoted slots is capped and labeled.
 * See DECISIONS D-036.
 */

export interface BoostCandidate {
  gigId: string;
  /** Organic relevance to the query, 0..1. */
  relevance: number;
  hasActiveBoost: boolean;
}

export interface RankedGig {
  gigId: string;
  relevance: number;
  promoted: boolean;
}

export interface BoostRankOptions {
  /** Boosted gigs below this relevance cannot take a promoted slot. */
  relevanceFloor: number;
  /** Maximum number of promoted slots. */
  promotedSlots: number;
}

export function rankWithBoosts(
  candidates: BoostCandidate[],
  opts: BoostRankOptions,
): RankedGig[] {
  const byRelevanceDesc = (a: BoostCandidate, b: BoostCandidate) => b.relevance - a.relevance;

  const promoted = candidates
    .filter((c) => c.hasActiveBoost && c.relevance >= opts.relevanceFloor)
    .sort(byRelevanceDesc)
    .slice(0, Math.max(0, opts.promotedSlots));

  const promotedIds = new Set(promoted.map((c) => c.gigId));

  const organic = candidates
    .filter((c) => !promotedIds.has(c.gigId))
    .sort(byRelevanceDesc);

  return [
    ...promoted.map((c) => ({ gigId: c.gigId, relevance: c.relevance, promoted: true })),
    ...organic.map((c) => ({ gigId: c.gigId, relevance: c.relevance, promoted: false })),
  ];
}

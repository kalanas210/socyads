/**
 * Creator verification logic (pure).
 *
 * Tiers (see DECISIONS D-034):
 *   API_VERIFIED  - metrics pulled live from the platform API (YouTube/Google OAuth)
 *   LIVE_VERIFIED - claimed metrics confirmed in a meeting screen-share AND the
 *                   public follower cross-check passes
 *   SELF_REPORTED - screenshots / unconfirmed
 */
import { VerificationTier } from '@prisma/client';

export interface PublicCheckResult {
  passed: boolean;
  /** claimed / fetched */
  ratio: number;
  /** |claimed − fetched| / fetched, as a percentage */
  deviationPct: number;
  claimed: number;
  fetched: number;
  /** True when we could not fetch a public count to compare against. */
  inconclusive: boolean;
}

/**
 * Gross-fake screen: does the claimed follower count plausibly match the public
 * number? Passes when within ±tolerance. If we couldn't fetch a public count the
 * result is inconclusive (cannot confirm → not passed).
 */
export function publicFollowerCheck(
  claimed: number,
  fetched: number | null | undefined,
  tolerancePct: number,
): PublicCheckResult {
  if (fetched == null || fetched <= 0) {
    return {
      passed: false,
      ratio: 0,
      deviationPct: Number.POSITIVE_INFINITY,
      claimed,
      fetched: fetched ?? 0,
      inconclusive: true,
    };
  }
  const deviationPct = (Math.abs(claimed - fetched) / fetched) * 100;
  return {
    passed: deviationPct <= tolerancePct,
    ratio: claimed / fetched,
    deviationPct,
    claimed,
    fetched,
    inconclusive: false,
  };
}

export interface TierInputs {
  /** Metrics fetched from the platform's official API. */
  apiVerified?: boolean;
  /** A verification meeting screen-share was completed. */
  liveConfirmed?: boolean;
  /** The public follower cross-check passed. */
  publicCheckPassed?: boolean;
}

export function resolveTier(i: TierInputs): VerificationTier {
  if (i.apiVerified) return VerificationTier.API_VERIFIED;
  if (i.liveConfirmed && i.publicCheckPassed) return VerificationTier.LIVE_VERIFIED;
  return VerificationTier.SELF_REPORTED;
}

export interface TierMeta {
  label: string;
  short: string;
  tone: 'success' | 'warning' | 'muted';
  description: string;
}

export const TIER_META: Record<VerificationTier, TierMeta> = {
  API_VERIFIED: {
    label: 'API-verified',
    short: 'Verified',
    tone: 'success',
    description: 'Audience numbers pulled directly from the platform API.',
  },
  LIVE_VERIFIED: {
    label: 'Live-verified',
    short: 'Live',
    tone: 'warning',
    description: 'Numbers confirmed on a live screen-share and cross-checked against the public profile.',
  },
  SELF_REPORTED: {
    label: 'Self-reported',
    short: 'Self-reported',
    tone: 'muted',
    description: 'Provided by the creator via screenshots; not independently confirmed.',
  },
};

/** Rank tiers for sorting (higher = more trusted). */
export function tierRank(tier: VerificationTier): number {
  switch (tier) {
    case VerificationTier.API_VERIFIED:
      return 3;
    case VerificationTier.LIVE_VERIFIED:
      return 2;
    default:
      return 1;
  }
}

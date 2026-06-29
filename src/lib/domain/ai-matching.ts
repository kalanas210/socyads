/**
 * Deterministic parts of the AI gig-matching pipeline (pure). The pipeline is:
 *   1. embed the buyer's query              (AiProvider - adapter)
 *   2. vector top-K over gig embeddings      (VectorStore - pgvector/memory)
 *   3. parse intent + re-rank + explain      (AiProvider - adapter)
 * This module holds step-3's deterministic intent filtering so it's testable
 * without an LLM. We never dump all gigs into a prompt.
 */
import type { Platform } from '@prisma/client';

export interface MatchIntent {
  platform?: Platform | null;
  category?: string | null;
  minBudgetCents?: number | null;
  maxBudgetCents?: number | null;
  keywords?: string[];
}

export interface MatchableGig {
  gigId: string;
  platform: Platform;
  category: string;
  /** Cheapest package price. */
  minPriceCents: number;
  /** Vector relevance to the query, 0..1. */
  relevance: number;
  hasActiveBoost: boolean;
}

/** Apply hard intent filters (budget, platform, category) before ranking. */
export function applyIntentFilters(gigs: MatchableGig[], intent: MatchIntent): MatchableGig[] {
  return gigs.filter((g) => {
    if (intent.platform && g.platform !== intent.platform) return false;
    if (intent.category && g.category.toLowerCase() !== intent.category.toLowerCase()) return false;
    if (intent.maxBudgetCents != null && g.minPriceCents > intent.maxBudgetCents) return false;
    if (intent.minBudgetCents != null && g.minPriceCents < intent.minBudgetCents) return false;
    return true;
  });
}

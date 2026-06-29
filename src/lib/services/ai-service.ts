/**
 * AI gig matching. Pipeline (see DECISIONS / spec): parse intent + embed query →
 * vector top-K (pgvector or in-app cosine) → hard intent filter → boost-aware
 * re-rank → LLM explanation. We never dump all gigs into a prompt.
 */
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { getAiProvider } from '@/lib/adapters/ai';
import { getVectorStore } from '@/lib/adapters/vector';
import { applyIntentFilters, type MatchableGig, type MatchIntent } from '@/lib/domain/ai-matching';
import { rankWithBoosts } from '@/lib/domain/boost';
import { gigCardSelect, toGigCardData, type GigCardData } from '@/lib/queries/gig-card';
import { formatMoney } from '@/lib/money';
import { spendPoints } from './points-service';

function currentPeriod(): string {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export interface PowerResult {
  text: string;
  charged: number;
  freeRemaining: number;
}

/** Points-gated AI power feature with a free monthly quota (tracked in AiQuota). */
export async function powerFeature(
  userId: string,
  feature: 'campaign-plan' | 'brief' | 'outreach',
  prompt: string,
): Promise<PowerResult> {
  const period = currentPeriod();
  const quota = await db.aiQuota.upsert({
    where: { userId_period: { userId, period } },
    create: { userId, period, used: 0 },
    update: {},
  });
  const isFree = quota.used < env.AI_FREE_MONTHLY_QUOTA;
  const charged = isFree ? 0 : env.AI_POWER_FEATURE_POINT_COST;

  // Spend first so an insufficient balance aborts before we do work (throws 402).
  if (!isFree) await spendPoints(db, userId, charged, 'AI_USAGE', { memo: `AI ${feature}` });

  const { text, tokens } = await getAiProvider().generate(feature, prompt);
  const updated = await db.aiQuota.update({
    where: { userId_period: { userId, period } },
    data: { used: { increment: 1 } },
  });
  await db.aiUsage.create({ data: { userId, feature, tokensUsed: tokens, pointsCharged: charged } });

  return { text, charged, freeRemaining: Math.max(0, env.AI_FREE_MONTHLY_QUOTA - updated.used) };
}

export async function getAiQuota(userId: string) {
  const quota = await db.aiQuota.findUnique({
    where: { userId_period: { userId, period: currentPeriod() } },
  });
  const used = quota?.used ?? 0;
  return {
    used,
    limit: env.AI_FREE_MONTHLY_QUOTA,
    freeRemaining: Math.max(0, env.AI_FREE_MONTHLY_QUOTA - used),
    pointCost: env.AI_POWER_FEATURE_POINT_COST,
  };
}

export interface MatchResult {
  gigs: GigCardData[];
  explanation: string;
  intent: MatchIntent;
}

export async function matchGigs(userId: string, query: string): Promise<MatchResult> {
  const ai = getAiProvider();

  // 1. Parse intent + embed the query.
  const [intent, embeds] = await Promise.all([ai.parseIntent(query), ai.embed([query])]);
  const queryVec = embeds[0];
  if (!queryVec) return { gigs: [], explanation: 'Could not process your query.', intent };

  // 2. Vector top-K candidates.
  const hits = await getVectorStore().search(queryVec, 24, true);
  if (hits.length === 0) {
    return { gigs: [], explanation: 'There are no active gigs to match yet.', intent };
  }
  const scoreById = new Map(hits.map((h) => [h.gigId, h.score]));

  const gigs = await db.gig.findMany({
    where: { id: { in: hits.map((h) => h.gigId) }, status: 'ACTIVE' },
    select: gigCardSelect,
  });
  const byId = new Map(gigs.map((g) => [g.id, g]));

  // 3. Hard intent filter.
  const matchable: MatchableGig[] = gigs.map((g) => ({
    gigId: g.id,
    platform: g.platform,
    category: g.category,
    minPriceCents: g.packages.length ? Math.min(...g.packages.map((p) => p.priceCents)) : 0,
    relevance: scoreById.get(g.id) ?? 0,
    hasActiveBoost: g.boosts.length > 0,
  }));
  const filtered = applyIntentFilters(matchable, intent);

  // 4. Boost-aware re-rank (respecting the relevance floor).
  const ranked = rankWithBoosts(
    filtered.map((m) => ({ gigId: m.gigId, relevance: m.relevance, hasActiveBoost: m.hasActiveBoost })),
    { relevanceFloor: env.BOOST_RELEVANCE_FLOOR, promotedSlots: env.BOOST_PROMOTED_SLOTS },
  ).slice(0, 8);

  const cards = ranked
    .map((r) => {
      const g = byId.get(r.gigId);
      return g ? toGigCardData(g, { promoted: r.promoted }) : null;
    })
    .filter((c): c is GigCardData => c !== null);

  // 5. LLM explanation over the shortlist (not all gigs).
  const { text, tokens } = await ai.explainMatches(
    query,
    cards.slice(0, 5).map((c) => ({
      title: c.title,
      platform: c.platform,
      priceLabel: formatMoney(c.fromPriceCents),
      category: c.category,
    })),
  );

  // Basic matching is free - log usage with 0 points charged.
  await db.aiUsage.create({ data: { userId, feature: 'match', tokensUsed: tokens, pointsCharged: 0 } }).catch(() => {});

  return { gigs: cards, explanation: text, intent };
}

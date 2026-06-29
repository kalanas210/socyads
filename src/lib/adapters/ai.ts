/**
 * AI provider behind an adapter. The `mock` is fully deterministic so AI gig
 * matching genuinely works in dev with no OpenAI key: embeddings use feature
 * hashing (shared words → similar vectors), intent parsing uses regex, and
 * explanations/power-features use templates.
 */
import { env } from '@/lib/env';
import type { MatchIntent } from '@/lib/domain/ai-matching';
import type { Platform } from '@prisma/client';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GigSummary {
  title: string;
  platform: string;
  priceLabel: string;
  category: string;
}

export interface AiProvider {
  readonly name: string;
  embed(texts: string[]): Promise<number[][]>;
  chat(messages: ChatMessage[], opts?: { maxTokens?: number; json?: boolean }): Promise<{ text: string; tokens: number }>;
  parseIntent(query: string): Promise<MatchIntent & { tokens: number }>;
  explainMatches(query: string, gigs: GigSummary[]): Promise<{ text: string; tokens: number }>;
  generate(feature: string, prompt: string): Promise<{ text: string; tokens: number }>;
}

// ── Shared deterministic helpers (also used as OpenAI fallbacks) ──

function fnv1a(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function featureHashEmbed(text: string, dim: number): number[] {
  const v = new Array<number>(dim).fill(0);
  const tokens = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  for (const tok of tokens) {
    const idx = fnv1a(tok) % dim;
    const sign = fnv1a(tok + '#') % 2 === 0 ? 1 : -1;
    v[idx] += sign;
  }
  const mag = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / mag);
}

const PLATFORM_WORDS: Record<string, Platform> = {
  youtube: 'YOUTUBE',
  yt: 'YOUTUBE',
  instagram: 'INSTAGRAM',
  insta: 'INSTAGRAM',
  ig: 'INSTAGRAM',
  tiktok: 'TIKTOK',
  facebook: 'FACEBOOK',
  fb: 'FACEBOOK',
};

export function parseIntentHeuristic(query: string): MatchIntent {
  const q = query.toLowerCase();
  let platform: Platform | null = null;
  for (const [word, p] of Object.entries(PLATFORM_WORDS)) {
    if (new RegExp(`\\b${word}\\b`).test(q)) {
      platform = p;
      break;
    }
  }
  // budget: "$500", "500 usd", "under 1000", "1k"
  let maxBudgetCents: number | null = null;
  const k = q.match(/\$?\s*(\d+(?:\.\d+)?)\s*k\b/);
  const plain = q.match(/(?:under|below|less than|max|budget|upto|up to|around|\$)\s*\$?\s*(\d{2,6})/);
  if (k) maxBudgetCents = Math.round(parseFloat(k[1] as string) * 1000 * 100);
  else if (plain) maxBudgetCents = Math.round(parseInt(plain[1] as string, 10) * 100);

  const keywords = (q.match(/[a-z]{3,}/g) ?? []).filter(
    (w) => !['the', 'and', 'for', 'with', 'need', 'want', 'looking', 'creator', 'influencer', 'budget', 'under'].includes(w),
  );
  return { platform, maxBudgetCents, keywords: keywords.slice(0, 8) };
}

// ── Mock provider ──

class MockAiProvider implements AiProvider {
  readonly name = 'mock';

  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((t) => featureHashEmbed(t, env.EMBED_DIM));
  }

  async chat(messages: ChatMessage[]): Promise<{ text: string; tokens: number }> {
    const last = messages.at(-1)?.content ?? '';
    return { text: `(mock) ${last.slice(0, 240)}`, tokens: 0 };
  }

  async parseIntent(query: string): Promise<MatchIntent & { tokens: number }> {
    return { ...parseIntentHeuristic(query), tokens: 0 };
  }

  async explainMatches(query: string, gigs: GigSummary[]): Promise<{ text: string; tokens: number }> {
    if (gigs.length === 0) {
      return { text: `I couldn't find a strong match for “${query}”. Try widening your budget or platform.`, tokens: 0 };
    }
    const top = gigs.slice(0, 3);
    const lines = top.map((g, i) => `${i + 1}. ${g.title} - ${g.platform}, from ${g.priceLabel}`);
    return {
      text: `Based on “${query}”, here are creators that fit best:\n${lines.join('\n')}\n\nThese rank highest for relevance${top[0] ? ` (top pick: ${top[0].title})` : ''}. Open any gig to compare packages and verified audience numbers.`,
      tokens: 0,
    };
  }

  async generate(feature: string, prompt: string): Promise<{ text: string; tokens: number }> {
    const templates: Record<string, string> = {
      'campaign-plan': `Campaign plan for: ${prompt}\n\n1. Objective & KPIs (reach, engagement, conversions)\n2. Creator mix: 1 hero (API-verified) + 3 micro creators\n3. Deliverables: 1 long-form + 3 shorts + 5 stories\n4. Timeline: 4 weeks (brief → produce → publish → report)\n5. Budget split: 60% hero / 40% micro\n6. Tracking: unique promo codes + UTM links`,
      brief: `Creative brief: ${prompt}\n\n• Hook (first 3s): lead with the problem\n• Key messages: 3 bullet benefits\n• Tone: authentic, energetic\n• Must-include: brand handle + CTA\n• Don'ts: no competitor mentions\n• Deliverable specs: 9:16, 30–45s, captions on`,
      outreach: `Outreach message: Hi {{creator}}, we love your ${prompt} content! We'd like to collaborate on a sponsored piece. Budget is flexible and we'll work around your style. Interested? - The CreatorHub Team`,
    };
    return { text: templates[feature] ?? `(${feature}) ${prompt}`, tokens: 0 };
  }
}

// ── OpenAI provider ──

class OpenAiProvider implements AiProvider {
  readonly name = 'openai';
  private readonly key = env.OPENAI_API_KEY ?? '';

  async embed(texts: string[]): Promise<number[][]> {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.key}` },
      body: JSON.stringify({ model: env.OPENAI_EMBED_MODEL, input: texts }),
    });
    if (!res.ok) throw new Error(`OpenAI embeddings failed: ${res.status}`);
    const json = (await res.json()) as { data: { embedding: number[] }[] };
    return json.data.map((d) => d.embedding);
  }

  async chat(
    messages: ChatMessage[],
    opts?: { maxTokens?: number; json?: boolean },
  ): Promise<{ text: string; tokens: number }> {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.key}` },
      body: JSON.stringify({
        model: env.OPENAI_CHAT_MODEL,
        messages,
        max_tokens: opts?.maxTokens ?? 600,
        ...(opts?.json ? { response_format: { type: 'json_object' } } : {}),
      }),
    });
    if (!res.ok) throw new Error(`OpenAI chat failed: ${res.status}`);
    const json = (await res.json()) as {
      choices: { message: { content: string } }[];
      usage?: { total_tokens: number };
    };
    return { text: json.choices[0]?.message.content ?? '', tokens: json.usage?.total_tokens ?? 0 };
  }

  async parseIntent(query: string): Promise<MatchIntent & { tokens: number }> {
    try {
      const { text, tokens } = await this.chat(
        [
          {
            role: 'system',
            content:
              'Extract influencer-marketing search intent as JSON with keys: platform (YOUTUBE|INSTAGRAM|TIKTOK|FACEBOOK|null), maxBudgetCents (integer cents|null), category (string|null), keywords (string[]). Only JSON.',
          },
          { role: 'user', content: query },
        ],
        { json: true, maxTokens: 200 },
      );
      const parsed = JSON.parse(text) as MatchIntent;
      return { ...parsed, tokens };
    } catch {
      return { ...parseIntentHeuristic(query), tokens: 0 };
    }
  }

  async explainMatches(query: string, gigs: GigSummary[]): Promise<{ text: string; tokens: number }> {
    const list = gigs
      .slice(0, 5)
      .map((g, i) => `${i + 1}. ${g.title} (${g.platform}, from ${g.priceLabel}, ${g.category})`)
      .join('\n');
    return this.chat(
      [
        { role: 'system', content: 'You are a concise marketplace matching assistant. 3-5 sentences, friendly.' },
        { role: 'user', content: `Buyer need: "${query}".\nTop candidates:\n${list}\n\nExplain why these fit and how to choose.` },
      ],
      { maxTokens: 320 },
    );
  }

  async generate(feature: string, prompt: string): Promise<{ text: string; tokens: number }> {
    return this.chat(
      [
        { role: 'system', content: `You are an expert influencer-marketing assistant generating a ${feature}.` },
        { role: 'user', content: prompt },
      ],
      { maxTokens: 700 },
    );
  }
}

let cached: AiProvider | undefined;
export function getAiProvider(): AiProvider {
  if (cached) return cached;
  cached = env.AI_PROVIDER === 'openai' && env.OPENAI_API_KEY ? new OpenAiProvider() : new MockAiProvider();
  return cached;
}

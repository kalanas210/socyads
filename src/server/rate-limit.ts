/**
 * In-memory sliding-window rate limiter (per-process; fine for dev/single-node).
 * Production should back this with Redis/Upstash via the same interface.
 */
import { env } from '@/lib/env';
import { errors } from './errors';

const globalForStore = globalThis as unknown as { __rlStore?: Map<string, number[]> };
const store = globalForStore.__rlStore ?? new Map<string, number[]>();
if (!globalForStore.__rlStore) globalForStore.__rlStore = store;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  if (env.RATE_LIMIT_DISABLED) return { allowed: true, remaining: limit };
  const now = Date.now();
  const hits = (store.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    store.set(key, hits);
    return { allowed: false, remaining: 0 };
  }
  hits.push(now);
  store.set(key, hits);
  return { allowed: true, remaining: limit - hits.length };
}

export function rateLimitOrThrow(key: string, limit: number, windowMs: number): void {
  if (!rateLimit(key, limit, windowMs).allowed) throw errors.rateLimited();
}

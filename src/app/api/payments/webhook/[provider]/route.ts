import type { NextRequest } from 'next/server';
import { route, ok, clientIp } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { processWebhook } from '@/lib/services/payment-service';

// Verified + idempotent webhook sink. Raw body is read before any parsing so the
// adapter can validate the provider signature.
export const POST = route(async (req: NextRequest, ctx) => {
  rateLimitOrThrow(`webhook:${clientIp(req)}`, 120, 60_000);
  const { provider } = await ctx.params;
  const rawBody = await req.text();
  const headers = Object.fromEntries(req.headers) as Record<string, string>;
  const query = Object.fromEntries(req.nextUrl.searchParams) as Record<string, string>;
  const result = await processWebhook(provider, { rawBody, headers, query });
  return ok(result);
});

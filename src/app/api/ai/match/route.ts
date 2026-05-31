import { withAuth, ok, parseBody } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { matchSchema } from '@/lib/validation/ai';
import { matchGigs } from '@/lib/services/ai-service';

export const POST = withAuth(async (req, session) => {
  rateLimitOrThrow(`aimatch:${session.sub}`, 30, 60_000);
  const { query } = await parseBody(req, matchSchema);
  return ok(await matchGigs(session.sub, query));
});

import { withAuth, ok, parseBody } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { powerFeatureSchema } from '@/lib/validation/ai';
import { powerFeature } from '@/lib/services/ai-service';

export const POST = withAuth(async (req, session) => {
  rateLimitOrThrow(`aipower:${session.sub}`, 15, 60_000);
  const { feature, prompt } = await parseBody(req, powerFeatureSchema);
  return ok(await powerFeature(session.sub, feature, prompt));
});

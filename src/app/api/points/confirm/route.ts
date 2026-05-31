import { withAuth, ok, parseBody } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { pointsPurchaseSchema } from '@/lib/validation/points';
import { confirmPointsPurchase } from '@/lib/services/points-service';

// Dev: the mock gateway confirms the points purchase here. In production a
// verified provider webhook drives the grant instead.
export const POST = withAuth(async (req, session) => {
  rateLimitOrThrow(`pointsbuy:${session.sub}`, 20, 60_000);
  const { points } = await parseBody(req, pointsPurchaseSchema);
  const balance = await confirmPointsPurchase(session.sub, points);
  return ok({ balance });
});

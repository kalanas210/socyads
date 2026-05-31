import { withAuth, ok, parseBody } from '@/server/api';
import { pointsPurchaseSchema } from '@/lib/validation/points';
import { pointsPurchaseCheckoutUrl } from '@/lib/services/points-service';

export const POST = withAuth(async (req, _session) => {
  const { points } = await parseBody(req, pointsPurchaseSchema);
  return ok({ checkoutUrl: pointsPurchaseCheckoutUrl(points) }, 201);
});

import { withAuth, ok, parseBody } from '@/server/api';
import { cancelSchema } from '@/lib/validation/order';
import { cancelOrder } from '@/lib/services/order-service';

export const POST = withAuth(async (req, session, ctx) => {
  const { id } = await ctx.params;
  const { reason } = await parseBody(req, cancelSchema);
  return ok(await cancelOrder(id, session.sub, session.role, reason));
});

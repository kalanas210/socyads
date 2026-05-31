import { withAuth, ok, parseBody } from '@/server/api';
import { disputeSchema } from '@/lib/validation/order';
import { disputeOrder } from '@/lib/services/order-service';

export const POST = withAuth(async (req, session, ctx) => {
  const { id } = await ctx.params;
  const { reason } = await parseBody(req, disputeSchema);
  return ok(await disputeOrder(id, session.sub, reason));
});

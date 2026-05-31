import { withAuth, ok } from '@/server/api';
import { acceptOrder } from '@/lib/services/order-service';

export const POST = withAuth(async (_req, session, ctx) => {
  const { id } = await ctx.params;
  return ok(await acceptOrder(id, session.sub));
});

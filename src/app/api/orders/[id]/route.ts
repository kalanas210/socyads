import { withAuth, ok } from '@/server/api';
import { getOrderForUser } from '@/lib/services/order-service';

export const GET = withAuth(async (_req, session, ctx) => {
  const { id } = await ctx.params;
  return ok(await getOrderForUser(id, session.sub, session.role));
});

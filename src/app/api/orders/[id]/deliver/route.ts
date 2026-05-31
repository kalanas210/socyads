import { withAuth, ok, parseBody } from '@/server/api';
import { deliverSchema } from '@/lib/validation/order';
import { deliverOrder } from '@/lib/services/order-service';

export const POST = withAuth(async (req, session, ctx) => {
  const { id } = await ctx.params;
  const { note, files } = await parseBody(req, deliverSchema);
  return ok(await deliverOrder(id, session.sub, note, files));
});

import { withAuth, ok, parseBody } from '@/server/api';
import { revisionSchema } from '@/lib/validation/order';
import { requestRevision } from '@/lib/services/order-service';

export const POST = withAuth(async (req, session, ctx) => {
  const { id } = await ctx.params;
  const { message } = await parseBody(req, revisionSchema);
  return ok(await requestRevision(id, session.sub, message));
});

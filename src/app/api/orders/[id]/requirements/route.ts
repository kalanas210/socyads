import { withAuth, ok, parseBody } from '@/server/api';
import { requirementsSchema } from '@/lib/validation/order';
import { submitRequirements } from '@/lib/services/order-service';

export const POST = withAuth(async (req, session, ctx) => {
  const { id } = await ctx.params;
  const { requirements } = await parseBody(req, requirementsSchema);
  return ok(await submitRequirements(id, session.sub, requirements));
});

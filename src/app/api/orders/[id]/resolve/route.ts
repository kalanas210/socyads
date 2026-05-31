import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { resolveSchema } from '@/lib/validation/order';
import { resolveDispute } from '@/lib/services/order-service';

export const POST = withRole(Role.ADMIN, async (req, _session, ctx) => {
  const { id } = await ctx.params;
  const { resolution } = await parseBody(req, resolveSchema);
  return ok(await resolveDispute(id, resolution));
});

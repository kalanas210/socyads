import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { moderateGigSchema } from '@/lib/validation/admin';
import { moderateGig } from '@/lib/services/admin-service';

export const POST = withRole(Role.ADMIN, async (req, _session, ctx) => {
  const { id } = await ctx.params;
  const { decision, reason } = await parseBody(req, moderateGigSchema);
  const gig = await moderateGig(id, decision, reason);
  return ok({ id: gig.id, status: gig.status });
});

import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { gigStatusActionSchema } from '@/lib/validation/gig';
import { setGigStatus } from '@/lib/services/gig-service';

export const PATCH = withRole(Role.SELLER, async (req, session, ctx) => {
  const { id } = await ctx.params;
  const { action } = await parseBody(req, gigStatusActionSchema);
  const gig = await setGigStatus(session.sub, id, action);
  return ok({ id: gig.id, status: gig.status });
});

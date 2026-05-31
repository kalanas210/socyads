import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { reviewApplicationSchema } from '@/lib/validation/admin';
import { reviewApplication } from '@/lib/services/admin-service';

export const POST = withRole(Role.ADMIN, async (req, session, ctx) => {
  const { id } = await ctx.params;
  const { decision, reason } = await parseBody(req, reviewApplicationSchema);
  const profile = await reviewApplication(session.sub, id, decision, reason);
  return ok({ id: profile.id, status: profile.applicationStatus });
});

import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { setUserActiveSchema } from '@/lib/validation/admin';
import { setUserActive, deleteUser } from '@/lib/services/admin-service';
import { errors } from '@/server/errors';

export const POST = withRole(Role.ADMIN, async (req, _session, ctx) => {
  const { id } = await ctx.params;
  const { active } = await parseBody(req, setUserActiveSchema);
  const user = await setUserActive(id, active);
  return ok(user);
});

export const DELETE = withRole(Role.ADMIN, async (_req, session, ctx) => {
  const { id } = await ctx.params;
  if (id === session.sub) throw errors.badRequest('You cannot delete your own account');
  return ok(await deleteUser(id));
});

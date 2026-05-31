import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { setUserActiveSchema } from '@/lib/validation/admin';
import { setUserActive } from '@/lib/services/admin-service';

export const POST = withRole(Role.ADMIN, async (req, _session, ctx) => {
  const { id } = await ctx.params;
  const { active } = await parseBody(req, setUserActiveSchema);
  const user = await setUserActive(id, active);
  return ok(user);
});

import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { adjustPointsSchema } from '@/lib/validation/admin';
import { adjustPoints } from '@/lib/services/admin-service';

export const POST = withRole(Role.ADMIN, async (req, _session) => {
  const { userId, delta, memo } = await parseBody(req, adjustPointsSchema);
  const result = await adjustPoints(userId, delta, memo);
  return ok(result);
});

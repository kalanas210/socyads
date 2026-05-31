import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { createBoostSchema } from '@/lib/validation/boost';
import { createBoost } from '@/lib/services/boost-service';

export const POST = withRole(Role.SELLER, async (req, session) => {
  const { gigId, days } = await parseBody(req, createBoostSchema);
  const boost = await createBoost(session.sub, gigId, days);
  return ok({ id: boost.id, endsAt: boost.endsAt, pointsSpent: boost.pointsSpent }, 201);
});

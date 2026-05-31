import type { NextRequest } from 'next/server';
import { route, ok, parseBody, clientIp } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { registerSchema } from '@/lib/validation/auth';
import { registerUser } from '@/lib/services/auth-service';
import { createSession } from '@/lib/auth/session';

export const POST = route(async (req: NextRequest) => {
  rateLimitOrThrow(`register:${clientIp(req)}`, 8, 60_000);
  const input = await parseBody(req, registerSchema);
  const user = await registerUser(input);
  await createSession(user);
  return ok(
    { id: user.id, name: user.name, email: user.email, role: user.role, pointsBalance: user.pointsBalance },
    201,
  );
});

import type { NextRequest } from 'next/server';
import { route, ok, parseBody, clientIp } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { loginSchema } from '@/lib/validation/auth';
import { loginUser } from '@/lib/services/auth-service';
import { createSession } from '@/lib/auth/session';

export const POST = route(async (req: NextRequest) => {
  rateLimitOrThrow(`login:${clientIp(req)}`, 10, 60_000);
  const { email, password } = await parseBody(req, loginSchema);
  const user = await loginUser(email, password);
  await createSession(user);
  return ok({ id: user.id, name: user.name, email: user.email, role: user.role });
});

import { cookies } from 'next/headers';
import { route, ok } from '@/server/api';
import { errors } from '@/server/errors';
import { REFRESH_COOKIE, verifyRefreshToken } from '@/lib/auth/jwt';
import { createSession } from '@/lib/auth/session';
import { db } from '@/lib/db';

export const POST = route(async () => {
  const jar = await cookies();
  const token = jar.get(REFRESH_COOKIE)?.value;
  const claims = token ? await verifyRefreshToken(token) : null;
  if (!claims) throw errors.unauthorized('Your session has expired');

  const user = await db.user.findUnique({ where: { id: claims.sub } });
  if (!user || !user.isActive || user.tokenVersion !== claims.tv) {
    throw errors.unauthorized('Your session has expired');
  }
  await createSession(user);
  return ok({ id: user.id, role: user.role });
});

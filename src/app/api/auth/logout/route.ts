import { route, ok } from '@/server/api';
import { getSessionClaims, clearSession } from '@/lib/auth/session';
import { bumpTokenVersion } from '@/lib/services/auth-service';

export const POST = route(async () => {
  const claims = await getSessionClaims();
  if (claims) await bumpTokenVersion(claims.sub);
  await clearSession();
  return ok({ success: true });
});

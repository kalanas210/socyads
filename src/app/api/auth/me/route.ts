import { route, ok } from '@/server/api';
import { getCurrentUser } from '@/lib/auth/session';

export const GET = route(async () => {
  const user = await getCurrentUser();
  if (!user) return ok(null);
  return ok({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    pointsBalance: user.pointsBalance,
    referralCode: user.referralCode,
  });
});

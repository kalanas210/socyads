import type { NextRequest } from 'next/server';
import { route, ok, parseBody, clientIp } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { forgotPasswordSchema } from '@/lib/validation/auth';
import { requestPasswordReset } from '@/lib/services/auth-service';
import { isDev } from '@/lib/env';

export const POST = route(async (req: NextRequest) => {
  rateLimitOrThrow(`forgot:${clientIp(req)}`, 5, 60_000);
  const { email } = await parseBody(req, forgotPasswordSchema);
  const token = await requestPasswordReset(email);
  // Always respond the same way (don't reveal whether the account exists).
  return ok({ sent: true, ...(isDev && token ? { devToken: token } : {}) });
});

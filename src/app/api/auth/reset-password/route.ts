import type { NextRequest } from 'next/server';
import { route, ok, parseBody, clientIp } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { resetPasswordSchema } from '@/lib/validation/auth';
import { resetPassword } from '@/lib/services/auth-service';

export const POST = route(async (req: NextRequest) => {
  rateLimitOrThrow(`reset:${clientIp(req)}`, 8, 60_000);
  const { token, password } = await parseBody(req, resetPasswordSchema);
  await resetPassword(token, password);
  return ok({ success: true });
});

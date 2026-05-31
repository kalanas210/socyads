import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { route } from '@/server/api';
import { errors } from '@/server/errors';
import { env } from '@/lib/env';
import { getGoogleAdapter } from '@/lib/auth/google';
import { googleUpsert } from '@/lib/services/auth-service';
import { createSession } from '@/lib/auth/session';

const OAUTH_STATE_COOKIE = 'ch_oauth_state';

export const GET = route(async (req: NextRequest) => {
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const jar = await cookies();
  const savedState = jar.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !savedState || state !== savedState) {
    throw errors.badRequest('Invalid or expired sign-in attempt. Please try again.');
  }

  let parsed: { role?: 'BUYER' | 'SELLER'; next?: string } = {};
  try {
    parsed = JSON.parse(Buffer.from(state, 'base64url').toString('utf8'));
  } catch {
    throw errors.badRequest('Invalid sign-in state');
  }

  const { profile } = await getGoogleAdapter().exchangeCode(code, 'login');
  const user = await googleUpsert(profile, parsed.role);
  await createSession(user);

  const dest = new URL(parsed.next && parsed.next.startsWith('/') ? parsed.next : '/dashboard', env.APP_URL);
  const res = NextResponse.redirect(dest);
  res.cookies.delete(OAUTH_STATE_COOKIE);
  return res;
});

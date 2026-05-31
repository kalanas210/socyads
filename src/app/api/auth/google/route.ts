import { NextResponse, type NextRequest } from 'next/server';
import { route } from '@/server/api';
import { isProd } from '@/lib/env';
import { getGoogleAdapter } from '@/lib/auth/google';
import { randomToken } from '@/lib/ids';

const OAUTH_STATE_COOKIE = 'ch_oauth_state';

export const GET = route(async (req: NextRequest) => {
  const role = req.nextUrl.searchParams.get('role') === 'SELLER' ? 'SELLER' : 'BUYER';
  const next = req.nextUrl.searchParams.get('next') ?? '/dashboard';
  const state = Buffer.from(JSON.stringify({ role, next, nonce: randomToken(8) })).toString(
    'base64url',
  );

  const url = getGoogleAdapter().getAuthUrl(state, 'login');
  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 600,
  });
  return res;
});

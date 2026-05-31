import { NextResponse } from 'next/server';
import { withAuth } from '@/server/api';
import { isProd } from '@/lib/env';
import { getGoogleAdapter } from '@/lib/auth/google';
import { randomToken } from '@/lib/ids';

const YT_STATE_COOKIE = 'ch_yt_state';

export const GET = withAuth(async (_req, session) => {
  const state = Buffer.from(JSON.stringify({ sub: session.sub, nonce: randomToken(8) })).toString('base64url');
  const url = getGoogleAdapter().getAuthUrl(state, 'youtube');
  const res = NextResponse.redirect(url);
  res.cookies.set(YT_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 600,
  });
  return res;
});

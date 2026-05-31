import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { route } from '@/server/api';
import { env } from '@/lib/env';
import { getSessionClaims } from '@/lib/auth/session';
import { getGoogleAdapter } from '@/lib/auth/google';
import { connectYouTube } from '@/lib/services/seller-service';

const YT_STATE_COOKIE = 'ch_yt_state';

export const GET = route(async (req: NextRequest) => {
  const session = await getSessionClaims();
  if (!session) return NextResponse.redirect(new URL('/login', env.APP_URL));

  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const jar = await cookies();
  const saved = jar.get(YT_STATE_COOKIE)?.value;

  const fail = () => NextResponse.redirect(new URL('/verify?error=oauth', env.APP_URL));
  if (!code || !state || !saved || state !== saved) return fail();

  const adapter = getGoogleAdapter();
  const { profile, tokens } = await adapter.exchangeCode(code, 'youtube');
  const metrics = await adapter.fetchYouTube(tokens);
  if (!metrics) return fail();

  await connectYouTube(session.sub, metrics, profile.name);

  const res = NextResponse.redirect(new URL('/verify?connected=youtube', env.APP_URL));
  res.cookies.delete(YT_STATE_COOKIE);
  return res;
});

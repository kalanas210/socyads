import { NextResponse, type NextRequest } from 'next/server';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  signAccessToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '@/lib/auth/jwt';

const PROTECTED = [
  /^\/dashboard/,
  /^\/orders/,
  /^\/messages/,
  /^\/meetings/,
  /^\/points/,
  /^\/referrals/,
  /^\/settings/,
  /^\/notifications/,
  /^\/favorites/,
  /^\/sell/,
  /^\/verify/,
  /^\/admin/,
];
const ADMIN_ONLY = [/^\/admin/];

function matches(patterns: RegExp[], path: string): boolean {
  return patterns.some((re) => re.test(path));
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  let claims = null as Awaited<ReturnType<typeof verifyAccessToken>>;
  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  if (accessToken) claims = await verifyAccessToken(accessToken);

  let response: NextResponse | null = null;

  // Silent rotation: access missing/expired but refresh still valid → re-mint.
  if (!claims) {
    const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
    const refreshClaims = refreshToken ? await verifyRefreshToken(refreshToken) : null;
    if (refreshClaims) {
      claims = refreshClaims;
      const fresh = await signAccessToken(refreshClaims);
      response = NextResponse.next();
      response.cookies.set(ACCESS_COOKIE, fresh, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }
  }

  if (matches(PROTECTED, pathname)) {
    if (!claims) {
      const url = req.nextUrl.clone();
      url.pathname = '/login';
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    if (matches(ADMIN_ONLY, pathname) && claims.role !== 'ADMIN') {
      const url = req.nextUrl.clone();
      url.pathname = '/dashboard';
      url.search = '';
      return NextResponse.redirect(url);
    }
  }

  return response ?? NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|uploads|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico|css|js)$).*)',
  ],
};

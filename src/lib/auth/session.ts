/**
 * Session cookie management + current-user lookup. Used by route handlers,
 * server actions, and server components. Cookie writes only work in route
 * handlers / server actions (Next limitation); reads work everywhere.
 */
import { cookies } from 'next/headers';
import { isProd } from '@/lib/env';
import { db } from '@/lib/db';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  type SessionClaims,
} from './jwt';
import type { User } from '@prisma/client';

const baseCookie = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: isProd,
  path: '/',
};

const ACCESS_MAX_AGE = 60 * 60 * 24 * 30; // cookie lives 30d; JWT exp is the real gate
const REFRESH_MAX_AGE = 60 * 60 * 24 * 30;

export function claimsFromUser(user: Pick<User, 'id' | 'role' | 'name' | 'email' | 'tokenVersion'>): SessionClaims {
  return { sub: user.id, role: user.role, name: user.name, email: user.email, tv: user.tokenVersion };
}

export async function createSession(
  user: Pick<User, 'id' | 'role' | 'name' | 'email' | 'tokenVersion'>,
): Promise<void> {
  const claims = claimsFromUser(user);
  const [access, refresh] = await Promise.all([
    signAccessToken(claims),
    signRefreshToken(claims),
  ]);
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, access, { ...baseCookie, maxAge: ACCESS_MAX_AGE });
  jar.set(REFRESH_COOKIE, refresh, { ...baseCookie, maxAge: REFRESH_MAX_AGE });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

/** Read+verify access claims from the cookie (no DB). */
export async function getSessionClaims(): Promise<SessionClaims | null> {
  const jar = await cookies();
  const token = jar.get(ACCESS_COOKIE)?.value;
  if (token) {
    const claims = await verifyAccessToken(token);
    if (claims) return claims;
  }
  // Fall back to the refresh token (middleware normally rotates access, but
  // server components can't set cookies, so we still honor a valid refresh).
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  return refresh ? verifyRefreshToken(refresh) : null;
}

/** Full current user with a DB check (isActive + tokenVersion). */
export async function getCurrentUser(): Promise<User | null> {
  const claims = await getSessionClaims();
  if (!claims) return null;
  const user = await db.user.findUnique({ where: { id: claims.sub } });
  if (!user || !user.isActive || user.tokenVersion !== claims.tv) return null;
  return user;
}

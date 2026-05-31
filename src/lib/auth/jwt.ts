/**
 * JWT access + refresh tokens via `jose` (edge-safe — used by middleware).
 * Both tokens carry the same identity claims; they differ only in secret + TTL.
 * `tv` (tokenVersion) lets us revoke all sessions by bumping User.tokenVersion.
 */
import { SignJWT, jwtVerify } from 'jose';
import { env } from '@/lib/env';
import type { Role } from '@prisma/client';

export interface SessionClaims {
  sub: string;
  role: Role;
  name: string;
  email: string;
  tv: number;
}

const accessSecret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const refreshSecret = new TextEncoder().encode(env.JWT_REFRESH_SECRET);

async function sign(claims: SessionClaims, secret: Uint8Array, ttl: string): Promise<string> {
  return new SignJWT({ role: claims.role, name: claims.name, email: claims.email, tv: claims.tv })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(secret);
}

export function signAccessToken(claims: SessionClaims): Promise<string> {
  return sign(claims, accessSecret, env.ACCESS_TOKEN_TTL);
}

export function signRefreshToken(claims: SessionClaims): Promise<string> {
  return sign(claims, refreshSecret, env.REFRESH_TOKEN_TTL);
}

async function verify(token: string, secret: Uint8Array): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (typeof payload.sub !== 'string') return null;
    return {
      sub: payload.sub,
      role: payload.role as Role,
      name: (payload.name as string) ?? '',
      email: (payload.email as string) ?? '',
      tv: (payload.tv as number) ?? 0,
    };
  } catch {
    return null;
  }
}

export function verifyAccessToken(token: string): Promise<SessionClaims | null> {
  return verify(token, accessSecret);
}

export function verifyRefreshToken(token: string): Promise<SessionClaims | null> {
  return verify(token, refreshSecret);
}

export const ACCESS_COOKIE = 'ch_access';
export const REFRESH_COOKIE = 'ch_refresh';

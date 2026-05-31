/**
 * Route-handler plumbing: a typed JSON envelope, central error mapping, and
 * auth/role wrappers so every protected handler is guarded the same way.
 *
 * Response shape: { ok: true, data } | { ok: false, error: { code, message, details? } }
 */
import { NextResponse, type NextRequest } from 'next/server';
import { z, ZodError } from 'zod';
import type { Role } from '@prisma/client';
import { AppError, type ErrorCode } from './errors';
import { getSessionClaims } from '@/lib/auth/session';
import type { SessionClaims } from '@/lib/auth/jwt';
import { InvalidTransitionError } from '@/lib/domain/order-state-machine';
import { InsufficientPointsError } from '@/lib/domain/points';

export interface ApiContext {
  params: Promise<Record<string, string>>;
}

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(code: ErrorCode, message: string, status: number, details?: unknown): NextResponse {
  return NextResponse.json(
    { ok: false, error: { code, message, ...(details !== undefined ? { details } : {}) } },
    { status },
  );
}

export function handleError(err: unknown): NextResponse {
  if (err instanceof AppError) return fail(err.code, err.message, err.status, err.details);
  if (err instanceof ZodError) return fail('VALIDATION', 'Invalid input', 422, err.flatten());
  if (err instanceof InvalidTransitionError) return fail('INVALID_STATE', err.message, 409);
  if (err instanceof InsufficientPointsError) return fail('INSUFFICIENT_POINTS', err.message, 402);
  // eslint-disable-next-line no-console
  console.error('[api] Unhandled error:', err);
  return fail('INTERNAL', 'Something went wrong on our end', 500);
}

export type RouteHandler = (req: NextRequest, ctx: ApiContext) => Promise<NextResponse> | NextResponse;
export type AuthedHandler = (
  req: NextRequest,
  session: SessionClaims,
  ctx: ApiContext,
) => Promise<NextResponse> | NextResponse;

export function route(handler: RouteHandler): RouteHandler {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      return handleError(err);
    }
  };
}

export function withAuth(handler: AuthedHandler): RouteHandler {
  return route(async (req, ctx) => {
    const session = await getSessionClaims();
    if (!session) throw new AppError('UNAUTHORIZED', 'Please sign in to continue', 401);
    return handler(req, session, ctx);
  });
}

export function withRole(role: Role | Role[], handler: AuthedHandler): RouteHandler {
  const roles = Array.isArray(role) ? role : [role];
  return withAuth((req, session, ctx) => {
    if (!roles.includes(session.role)) {
      throw new AppError('FORBIDDEN', "You don't have permission to do that", 403);
    }
    return handler(req, session, ctx);
  });
}

export async function parseBody<S extends z.ZodTypeAny>(
  req: NextRequest,
  schema: S,
): Promise<z.infer<S>> {
  const json = await req.json().catch(() => null);
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new AppError('VALIDATION', 'Invalid input', 422, result.error.flatten());
  }
  return result.data;
}

export function parseQuery<S extends z.ZodTypeAny>(req: NextRequest, schema: S): z.infer<S> {
  const obj = Object.fromEntries(req.nextUrl.searchParams.entries());
  const result = schema.safeParse(obj);
  if (!result.success) {
    throw new AppError('VALIDATION', 'Invalid query', 422, result.error.flatten());
  }
  return result.data;
}

export function clientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    'local'
  );
}

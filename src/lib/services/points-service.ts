/**
 * Points ledger writes. Always go through `grantPoints` so the balance and the
 * append-only ledger stay in lock-step and the spend-only invariant is enforced
 * (via domain/points.applyPoints). Pass a transaction client when composing with
 * other writes.
 */
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { applyPoints } from '@/lib/domain/points';
import { centsForPoints } from '@/lib/money';
import { errors } from '@/server/errors';
import { PointsReason, type Prisma } from '@prisma/client';

type Db = typeof db | Prisma.TransactionClient;

export async function grantPoints(
  client: Db,
  userId: string,
  delta: number,
  reason: PointsReason,
  opts?: { refId?: string; memo?: string },
): Promise<number> {
  const user = await client.user.findUnique({
    where: { id: userId },
    select: { pointsBalance: true },
  });
  if (!user) throw errors.notFound('User not found');

  const { balanceAfter } = applyPoints(user.pointsBalance, delta);
  await client.user.update({ where: { id: userId }, data: { pointsBalance: balanceAfter } });
  await client.pointsLedger.create({
    data: { userId, delta, balanceAfter, reason, refId: opts?.refId, memo: opts?.memo ?? '' },
  });
  return balanceAfter;
}

export async function spendPoints(
  client: Db,
  userId: string,
  cost: number,
  reason: PointsReason,
  opts?: { refId?: string; memo?: string },
): Promise<number> {
  return grantPoints(client, userId, -Math.abs(cost), reason, opts);
}

export async function getPointsData(userId: string) {
  const [user, ledger] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { pointsBalance: true } }),
    db.pointsLedger.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 60 }),
  ]);
  return { balance: user?.pointsBalance ?? 0, ledger };
}

/** Dev points checkout URL (mock gateway). Production wires a verified webhook. */
export function pointsPurchaseCheckoutUrl(points: number): string {
  const amount = centsForPoints(points, env.POINTS_PER_USD);
  const url = new URL('/checkout/mock', env.APP_URL);
  url.searchParams.set('purpose', 'points');
  url.searchParams.set('points', String(points));
  url.searchParams.set('amount', String(amount));
  url.searchParams.set('currency', env.DEFAULT_CURRENCY);
  url.searchParams.set('returnUrl', '/points');
  return url.toString();
}

export async function confirmPointsPurchase(userId: string, points: number): Promise<number> {
  if (points <= 0 || points > 1_000_000) throw errors.badRequest('Invalid points amount');
  return grantPoints(db, userId, points, PointsReason.PURCHASE, { memo: `Bought ${points} points` });
}

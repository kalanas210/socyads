/**
 * Points ledger writes. Always go through `grantPoints` so the balance and the
 * append-only ledger stay in lock-step and the spend-only invariant is enforced
 * (via domain/points.applyPoints). Pass a transaction client when composing with
 * other writes.
 */
import { db } from '@/lib/db';
import { applyPoints } from '@/lib/domain/points';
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

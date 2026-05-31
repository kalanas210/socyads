/**
 * Gig boosts. Sellers spend points to promote an ACTIVE gig into the limited,
 * clearly-labeled promoted slots. The relevance floor that keeps paid placement
 * honest is enforced at ranking time (domain/boost + listGigs/matchGigs).
 */
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { spendPoints } from './points-service';
import { errors } from '@/server/errors';
import { BoostStatus, GigStatus } from '@prisma/client';

export function boostCost(days: number): number {
  return env.BOOST_POINT_COST_PER_DAY * days;
}

export async function createBoost(sellerId: string, gigId: string, days: number) {
  const gig = await db.gig.findUnique({ where: { id: gigId }, select: { sellerId: true, status: true, title: true } });
  if (!gig) throw errors.notFound('Gig not found');
  if (gig.sellerId !== sellerId) throw errors.forbidden('This is not your gig');
  if (gig.status !== GigStatus.ACTIVE) throw errors.badRequest('Only active gigs can be boosted');

  const cost = boostCost(days);
  const now = new Date();
  const endsAt = new Date(now.getTime() + days * 86_400_000);

  return db.$transaction(async (tx) => {
    // Throws InsufficientPointsError (→ 402) if the seller can't afford it.
    await spendPoints(tx, sellerId, cost, 'BOOST_SPEND', { refId: gigId, memo: `Boost “${gig.title}” for ${days} day(s)` });
    return tx.boost.create({
      data: { gigId, slot: 0, startsAt: now, endsAt, pointsSpent: cost, status: BoostStatus.ACTIVE },
    });
  });
}

export async function listActiveBoosts(sellerId: string) {
  return db.boost.findMany({
    where: { status: BoostStatus.ACTIVE, endsAt: { gte: new Date() }, gig: { sellerId } },
    orderBy: { endsAt: 'desc' },
    include: { gig: { select: { title: true, slug: true } } },
  });
}

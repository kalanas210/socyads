import { db } from '@/lib/db';
import { LedgerKind, OrderStatus } from '@prisma/client';

export interface AnalyticsData {
  series: { date: string; gmv: number; revenue: number; signups: number; orders: number }[];
  gigStatus: { status: string; count: number }[];
  verification: { tier: string; count: number }[];
  points: { minted: number; spent: number };
  boosts: { count: number; pointsSpent: number };
  totals: { gmvCents: number; revenueCents: number; signups: number };
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function getAnalytics(days = 30): Promise<AnalyticsData> {
  const since = new Date(Date.now() - days * 86_400_000);

  const [orders, commissions, users, gigStatusGroups, verifyGroups, minted, spent, boosts] = await Promise.all([
    db.order.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, amountCents: true, status: true } }),
    db.ledgerEntry.findMany({ where: { kind: LedgerKind.COMMISSION, createdAt: { gte: since } }, select: { createdAt: true, amountCents: true } }),
    db.user.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    db.gig.groupBy({ by: ['status'], _count: true }),
    db.socialAccount.groupBy({ by: ['verificationTier'], _count: true }),
    db.pointsLedger.aggregate({ where: { delta: { gt: 0 } }, _sum: { delta: true } }),
    db.pointsLedger.aggregate({ where: { delta: { lt: 0 } }, _sum: { delta: true } }),
    db.boost.aggregate({ _count: true, _sum: { pointsSpent: true } }),
  ]);

  const series = new Map<string, { gmv: number; revenue: number; signups: number; orders: number }>();
  for (let i = days - 1; i >= 0; i--) {
    series.set(dayKey(new Date(Date.now() - i * 86_400_000)), { gmv: 0, revenue: 0, signups: 0, orders: 0 });
  }
  for (const o of orders) {
    const e = series.get(dayKey(o.createdAt));
    if (!e) continue;
    e.orders++;
    if (o.status === OrderStatus.COMPLETED) e.gmv += o.amountCents;
  }
  for (const c of commissions) {
    const e = series.get(dayKey(c.createdAt));
    if (e) e.revenue += c.amountCents;
  }
  for (const u of users) {
    const e = series.get(dayKey(u.createdAt));
    if (e) e.signups++;
  }

  return {
    series: [...series.entries()].map(([date, v]) => ({
      date: date.slice(5), // MM-DD
      gmv: Math.round(v.gmv / 100),
      revenue: Math.round(v.revenue / 100),
      signups: v.signups,
      orders: v.orders,
    })),
    gigStatus: gigStatusGroups.map((g) => ({ status: g.status, count: g._count })),
    verification: verifyGroups.map((v) => ({ tier: v.verificationTier, count: v._count })),
    points: { minted: minted._sum.delta ?? 0, spent: Math.abs(spent._sum.delta ?? 0) },
    boosts: { count: boosts._count, pointsSpent: boosts._sum.pointsSpent ?? 0 },
    totals: {
      gmvCents: orders.filter((o) => o.status === OrderStatus.COMPLETED).reduce((s, o) => s + o.amountCents, 0),
      revenueCents: commissions.reduce((s, c) => s + c.amountCents, 0),
      signups: users.length,
    },
  };
}

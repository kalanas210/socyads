import { db } from '@/lib/db';
import { strArray } from '@/lib/json';
import { OrderStatus, LedgerKind, GigStatus, ApplicationStatus } from '@prisma/client';

const recentInclude = {
  gig: { select: { title: true, images: true, platform: true } },
  buyer: { select: { id: true, name: true, avatarUrl: true } },
  seller: { select: { id: true, name: true, avatarUrl: true } },
} as const;

// `gig.images` is a Json column; coerce to string[] for the OrderList shape.
function withGigImages<T extends { gig: { images: unknown } }>(rows: T[]) {
  return rows.map((o) => ({ ...o, gig: { ...o.gig, images: strArray(o.gig.images) } }));
}

const ACTIVE_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING_REQUIREMENTS,
  OrderStatus.IN_PROGRESS,
  OrderStatus.DELIVERED,
  OrderStatus.REVISION_REQUESTED,
];

export async function buyerDashboard(userId: string) {
  const [active, completed, spent, recent, favorites] = await Promise.all([
    db.order.count({ where: { buyerId: userId, status: { in: ACTIVE_STATUSES } } }),
    db.order.count({ where: { buyerId: userId, status: OrderStatus.COMPLETED } }),
    db.order.aggregate({ where: { buyerId: userId, status: OrderStatus.COMPLETED }, _sum: { amountCents: true } }),
    db.order.findMany({ where: { buyerId: userId }, orderBy: { createdAt: 'desc' }, take: 6, include: recentInclude }),
    db.favorite.count({ where: { userId } }),
  ]);
  return { active, completed, spentCents: spent._sum.amountCents ?? 0, recent: withGigImages(recent), favorites };
}

export async function sellerDashboard(userId: string) {
  const [profile, activeGigs, pending, inProgress, recent] = await Promise.all([
    db.sellerProfile.findUnique({ where: { userId } }),
    db.gig.count({ where: { sellerId: userId, status: GigStatus.ACTIVE } }),
    db.order.count({ where: { sellerId: userId, status: OrderStatus.PENDING_REQUIREMENTS } }),
    db.order.count({ where: { sellerId: userId, status: { in: ACTIVE_STATUSES } } }),
    db.order.findMany({ where: { sellerId: userId }, orderBy: { createdAt: 'desc' }, take: 6, include: recentInclude }),
  ]);
  return { profile, activeGigs, pending, inProgress, recent: withGigImages(recent) };
}

export async function adminSummary() {
  const [gmv, revenue, users, sellers, activeGigs, pendingGigs, pendingApps, disputes] = await Promise.all([
    db.order.aggregate({ where: { status: OrderStatus.COMPLETED }, _sum: { amountCents: true } }),
    db.ledgerEntry.aggregate({ where: { kind: LedgerKind.COMMISSION }, _sum: { amountCents: true } }),
    db.user.count(),
    db.sellerProfile.count({ where: { applicationStatus: ApplicationStatus.APPROVED } }),
    db.gig.count({ where: { status: GigStatus.ACTIVE } }),
    db.gig.count({ where: { status: GigStatus.PENDING } }),
    db.sellerProfile.count({ where: { applicationStatus: ApplicationStatus.PENDING } }),
    db.order.count({ where: { status: OrderStatus.DISPUTED } }),
  ]);
  return {
    gmvCents: gmv._sum.amountCents ?? 0,
    revenueCents: revenue._sum.amountCents ?? 0,
    users,
    sellers,
    activeGigs,
    pendingGigs,
    pendingApps,
    disputes,
  };
}

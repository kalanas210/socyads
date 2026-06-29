/**
 * Admin moderation + management. All functions assume the caller is an admin
 * (enforced at the route layer via withRole(ADMIN)).
 */
import { db } from '@/lib/db';
import { notify } from './notification-service';
import { grantPoints } from './points-service';
import { indexGigEmbedding } from './gig-service';
import { errors } from '@/server/errors';
import {
  ApplicationStatus,
  GigStatus,
  KycStatus,
  NotificationKind,
  OrderStatus,
  PointsReason,
  Role,
} from '@prisma/client';

export async function listApplications(status: ApplicationStatus = ApplicationStatus.PENDING) {
  return db.sellerProfile.findMany({
    where: { applicationStatus: status },
    orderBy: { appliedAt: 'desc' },
    include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } }, socialAccounts: true },
  });
}

export async function reviewApplication(
  adminId: string,
  profileId: string,
  decision: 'APPROVE' | 'REJECT',
  reason?: string,
) {
  const profile = await db.sellerProfile.findUnique({ where: { id: profileId } });
  if (!profile) throw errors.notFound('Application not found');

  const approved = decision === 'APPROVE';
  const updated = await db.sellerProfile.update({
    where: { id: profileId },
    data: {
      applicationStatus: approved ? ApplicationStatus.APPROVED : ApplicationStatus.REJECTED,
      reviewedAt: new Date(),
      reviewedById: adminId,
      rejectionReason: approved ? null : reason,
      kycStatus: approved ? KycStatus.APPROVED : profile.kycStatus,
    },
  });
  await notify(
    db,
    profile.userId,
    NotificationKind.SYSTEM,
    approved ? 'Seller application approved 🎉' : 'Seller application update',
    approved ? 'You can now publish gigs and start selling.' : `Your application needs changes: ${reason ?? 'see details'}.`,
    approved ? '/sell/gigs/new' : '/sell/apply',
  );
  return updated;
}

export async function listGigsForModeration(status: GigStatus = GigStatus.PENDING) {
  return db.gig.findMany({
    where: { status },
    orderBy: { createdAt: 'desc' },
    include: {
      seller: { select: { id: true, name: true, avatarUrl: true } },
      packages: { select: { priceCents: true } },
    },
  });
}

export async function moderateGig(gigId: string, decision: 'APPROVE' | 'DENY', reason?: string) {
  const gig = await db.gig.findUnique({ where: { id: gigId }, select: { sellerId: true, title: true } });
  if (!gig) throw errors.notFound('Gig not found');

  const approved = decision === 'APPROVE';
  const updated = await db.gig.update({
    where: { id: gigId },
    data: { status: approved ? GigStatus.ACTIVE : GigStatus.DENIED, deniedReason: approved ? null : reason },
  });
  if (approved) await indexGigEmbedding(gigId);
  await notify(
    db,
    gig.sellerId,
    approved ? NotificationKind.SYSTEM : NotificationKind.SYSTEM,
    approved ? 'Gig approved ✅' : 'Gig needs changes',
    approved ? `“${gig.title}” is now live.` : `“${gig.title}” was denied: ${reason ?? 'see guidelines'}.`,
    '/sell/gigs',
  );
  return updated;
}

export async function listUsers(query?: string) {
  return db.user.findMany({
    where: query
      ? { OR: [{ name: { contains: query } }, { email: { contains: query } }] }
      : undefined,
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: { id: true, name: true, email: true, role: true, isActive: true, pointsBalance: true, createdAt: true },
  });
}

export async function setUserActive(userId: string, active: boolean) {
  // Deactivating bumps tokenVersion to force the user's sessions to expire.
  return db.user.update({
    where: { id: userId },
    data: { isActive: active, ...(active ? {} : { tokenVersion: { increment: 1 } }) },
    select: { id: true, isActive: true },
  });
}

export async function listDisputes() {
  return db.order.findMany({
    where: { status: OrderStatus.DISPUTED },
    orderBy: { disputedAt: 'desc' },
    include: {
      gig: { select: { title: true, slug: true, images: true, platform: true } },
      buyer: { select: { id: true, name: true, avatarUrl: true } },
      seller: { select: { id: true, name: true, avatarUrl: true } },
    },
  });
}

export async function adjustPoints(userId: string, delta: number, memo: string) {
  await grantPoints(db, userId, delta, PointsReason.ADMIN_ADJUST, { memo });
  await notify(db, userId, NotificationKind.SYSTEM, 'Points adjusted', `An admin adjusted your balance by ${delta > 0 ? '+' : ''}${delta} points.`, '/points');
  return db.user.findUnique({ where: { id: userId }, select: { pointsBalance: true } });
}

/**
 * Hard-delete a gig and everything that depends on it. Several relations restrict
 * (orders, reviews) rather than cascade, so dependents are cleared in FK-safe
 * order inside a transaction. Used to remove demo/dummy content from the admin
 * panel so it can be replaced with real listings.
 */
export async function deleteGig(gigId: string) {
  const gig = await db.gig.findUnique({ where: { id: gigId }, select: { id: true } });
  if (!gig) throw errors.notFound('Gig not found');

  await db.$transaction(async (tx) => {
    const orders = await tx.order.findMany({ where: { gigId }, select: { id: true } });
    const orderIds = orders.map((o) => o.id);
    if (orderIds.length) {
      await tx.conversation.deleteMany({ where: { orderId: { in: orderIds } } });
      await tx.ledgerEntry.deleteMany({ where: { orderId: { in: orderIds } } });
    }
    await tx.review.deleteMany({
      where: { OR: [{ gigId }, ...(orderIds.length ? [{ orderId: { in: orderIds } }] : [])] },
    });
    if (orderIds.length) await tx.order.deleteMany({ where: { id: { in: orderIds } } });
    // Gig cascade removes packages, embedding, boosts, and favorites.
    await tx.gig.delete({ where: { id: gigId } });
  });

  return { id: gigId, deleted: true };
}

/**
 * Hard-delete a user (creator or buyer) and their entire footprint: gigs, orders,
 * reviews, conversations, meetings, ledger, and (via cascade) profile, points,
 * notifications, etc. Refuses to delete an admin account. For removing demo data.
 */
export async function deleteUser(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
  if (!user) throw errors.notFound('User not found');
  if (user.role === Role.ADMIN) throw errors.badRequest('Admin accounts cannot be deleted here');

  await db.$transaction(async (tx) => {
    const gigs = await tx.gig.findMany({ where: { sellerId: userId }, select: { id: true } });
    const gigIds = gigs.map((g) => g.id);
    const orders = await tx.order.findMany({
      where: { OR: [{ buyerId: userId }, { sellerId: userId }, ...(gigIds.length ? [{ gigId: { in: gigIds } }] : [])] },
      select: { id: true },
    });
    const orderIds = orders.map((o) => o.id);

    // Conversations (and, by cascade, their messages) touching this user or order.
    await tx.conversation.deleteMany({
      where: {
        OR: [
          { participantAId: userId },
          { participantBId: userId },
          ...(orderIds.length ? [{ orderId: { in: orderIds } }] : []),
        ],
      },
    });
    await tx.ledgerEntry.deleteMany({
      where: { OR: [{ userId }, ...(orderIds.length ? [{ orderId: { in: orderIds } }] : [])] },
    });
    await tx.review.deleteMany({
      where: {
        OR: [
          { authorId: userId },
          { targetId: userId },
          ...(gigIds.length ? [{ gigId: { in: gigIds } }] : []),
          ...(orderIds.length ? [{ orderId: { in: orderIds } }] : []),
        ],
      },
    });
    if (orderIds.length) await tx.order.deleteMany({ where: { id: { in: orderIds } } });
    await tx.meeting.deleteMany({ where: { OR: [{ buyerId: userId }, { sellerId: userId }] } });
    await tx.referral.deleteMany({ where: { OR: [{ referrerId: userId }, { referredUserId: userId }] } });
    // User cascade removes seller profile + social accounts, gigs (+packages,
    // embedding, boosts, favorites), points ledger, ai usage/quota, notifications,
    // favorites, availability, and password resets.
    await tx.user.delete({ where: { id: userId } });
  });

  return { id: userId, deleted: true };
}

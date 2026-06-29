/**
 * Order lifecycle service. All state changes go through the pure escrow state
 * machine (domain/order-state-machine); this layer persists the resulting state
 * + ledger effects and applies side effects (seller earnings, referral rewards,
 * notifications) atomically.
 */
import { db } from '@/lib/db';
import { strArray } from '@/lib/json';
import { env } from '@/lib/env';
import {
  applyOrderEvent,
  type OrderEvent,
  type OrderState,
  type OrderContext,
} from '@/lib/domain/order-state-machine';
import { evaluateReferralReward } from '@/lib/domain/referral';
import { generateOrderNumber } from '@/lib/domain/order-number';
import { cryptoRandom } from '@/lib/ids';
import { grantPoints } from './points-service';
import { notify } from './notification-service';
import { getOrCreateConversation } from './conversation-service';
import { errors } from '@/server/errors';
import {
  GigStatus,
  OrderStatus,
  PaymentStatus,
  PaymentState,
  ReferralStatus,
  NotificationKind,
  Role,
  type PackageTier,
  type Prisma,
} from '@prisma/client';

type Tx = Prisma.TransactionClient;

function toState(o: { status: OrderStatus; paymentStatus: PaymentStatus; revisionCount: number; maxRevisions: number }): OrderState {
  return { status: o.status, paymentStatus: o.paymentStatus, revisionCount: o.revisionCount, maxRevisions: o.maxRevisions };
}

function context(o: { amountCents: number; buyerId: string; sellerId: string; currency: string }): OrderContext {
  return {
    amountCents: o.amountCents,
    commissionBps: env.PLATFORM_COMMISSION_BPS,
    buyerId: o.buyerId,
    sellerId: o.sellerId,
    currency: o.currency,
  };
}

/** Create an order (UNPAID) ready for checkout. Payment row is added by payment-service. */
export async function createOrder(buyerId: string, gigId: string, packageTier: PackageTier) {
  const gig = await db.gig.findUnique({
    where: { id: gigId },
    include: { packages: { where: { tier: packageTier } } },
  });
  if (!gig || gig.status !== GigStatus.ACTIVE) throw errors.notFound('This gig is not available');
  if (gig.sellerId === buyerId) throw errors.badRequest('You cannot order your own gig');
  const pkg = gig.packages[0];
  if (!pkg) throw errors.badRequest('Selected package not found');

  const order = await db.order.create({
    data: {
      orderNumber: generateOrderNumber(new Date(), cryptoRandom),
      gigId,
      packageTier,
      buyerId,
      sellerId: gig.sellerId,
      status: OrderStatus.PENDING_REQUIREMENTS,
      paymentStatus: PaymentStatus.UNPAID,
      amountCents: pkg.priceCents,
      currency: env.DEFAULT_CURRENCY,
      maxRevisions: pkg.revisions,
      dueAt: new Date(Date.now() + pkg.deliveryDays * 86_400_000),
    },
  });
  // Order-linked conversation so both sides can collaborate.
  await getOrCreateConversation(db, buyerId, gig.sellerId, order.id);
  return order;
}

/** Mark escrow funded (called by the verified webhook). Idempotent. */
export async function markOrderPaid(tx: Tx, orderId: string): Promise<void> {
  const order = await tx.order.findUnique({ where: { id: orderId } });
  if (!order) return;
  if (order.paymentStatus !== PaymentStatus.UNPAID) return; // already funded - idempotent

  const { state, ledger } = applyOrderEvent(toState(order), { type: 'PAY' }, context(order));
  await tx.order.update({ where: { id: orderId }, data: { paymentStatus: state.paymentStatus } });
  for (const l of ledger) {
    await tx.ledgerEntry.create({
      data: { orderId, kind: l.kind, amountCents: l.amountCents, userId: l.userId, memo: l.memo, currency: order.currency },
    });
  }
  await tx.payment.updateMany({ where: { orderId }, data: { state: PaymentState.HELD } });
  await notify(
    tx,
    order.sellerId,
    NotificationKind.ORDER,
    'New paid order 🎉',
    `Order ${order.orderNumber} is funded in escrow. Waiting on the buyer's requirements.`,
    `/orders/${order.id}`,
  );
}

interface CommitOptions {
  patch?: Prisma.OrderUpdateInput;
  releaseSideEffects?: boolean;
  refundSideEffects?: boolean;
}

async function commit(tx: Tx, order: OrderRow, event: OrderEvent, opts: CommitOptions = {}) {
  const { state, ledger } = applyOrderEvent(toState(order), event, context(order));
  const split = ledger.find((l) => l.kind === 'ESCROW_RELEASE');

  await tx.order.update({
    where: { id: order.id },
    data: {
      status: state.status,
      paymentStatus: state.paymentStatus,
      revisionCount: state.revisionCount,
      commissionCents: opts.releaseSideEffects ? order.amountCents - (split?.amountCents ?? 0) : order.commissionCents,
      sellerEarningsCents: opts.releaseSideEffects ? (split?.amountCents ?? 0) : order.sellerEarningsCents,
      ...opts.patch,
    },
  });
  for (const l of ledger) {
    await tx.ledgerEntry.create({
      data: { orderId: order.id, kind: l.kind, amountCents: l.amountCents, userId: l.userId, memo: l.memo, currency: order.currency },
    });
  }

  if (opts.releaseSideEffects) {
    await tx.payment.updateMany({ where: { orderId: order.id }, data: { state: PaymentState.RELEASED } });
    await tx.sellerProfile.update({
      where: { userId: order.sellerId },
      data: { totalEarningsCents: { increment: split?.amountCents ?? 0 }, completedOrders: { increment: 1 } },
    });
    await tx.gig.update({ where: { id: order.gigId }, data: { orderCount: { increment: 1 } } });
    await maybeRewardReferral(tx, order.buyerId);
  }
  if (opts.refundSideEffects) {
    await tx.payment.updateMany({ where: { orderId: order.id }, data: { state: PaymentState.REFUNDED } });
  }
  return state;
}

async function maybeRewardReferral(tx: Tx, buyerId: string): Promise<void> {
  const referral = await tx.referral.findFirst({
    where: { referredUserId: buyerId, status: ReferralStatus.PENDING },
  });
  if (!referral) return;
  const completed = await tx.order.count({ where: { buyerId, status: OrderStatus.COMPLETED } });
  const result = evaluateReferralReward({ status: referral.status, referredCompletedOrders: completed }, 1);
  if (!result.grantReward) return;

  await tx.referral.update({
    where: { id: referral.id },
    data: { status: ReferralStatus.REWARDED, qualifiedAt: new Date(), rewardGrantedAt: new Date() },
  });
  await grantPoints(tx, referral.referrerId, referral.rewardPoints, 'REFERRAL_REWARD', {
    refId: referral.id,
    memo: 'Referral reward - referred user completed their first order',
  });
  await notify(
    tx,
    referral.referrerId,
    NotificationKind.REFERRAL,
    'Referral reward earned! 🎁',
    `You earned ${referral.rewardPoints} points - your referral completed their first order.`,
    '/referrals',
  );
}

type OrderRow = Awaited<ReturnType<typeof loadOrder>>;
async function loadOrder(tx: Tx, orderId: string) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { gig: { select: { slug: true, title: true } } },
  });
  if (!order) throw errors.notFound('Order not found');
  return order;
}

function assert(condition: boolean, message = 'Not allowed') {
  if (!condition) throw errors.forbidden(message);
}

// ── Actions ──

export async function submitRequirements(orderId: string, userId: string, requirements: string) {
  return db.$transaction(async (tx) => {
    const order = await loadOrder(tx, orderId);
    assert(order.buyerId === userId, 'Only the buyer can submit requirements');
    await commit(tx, order, { type: 'SUBMIT_REQUIREMENTS' }, { patch: { requirements } });
    await notify(tx, order.sellerId, NotificationKind.ORDER, 'Requirements submitted', `The buyer submitted requirements for ${order.orderNumber}. You can start now.`, `/orders/${orderId}`);
    return tx.order.findUnique({ where: { id: orderId } });
  });
}

export async function deliverOrder(orderId: string, userId: string, note: string, files: string[]) {
  return db.$transaction(async (tx) => {
    const order = await loadOrder(tx, orderId);
    assert(order.sellerId === userId, 'Only the seller can deliver');
    await commit(tx, order, { type: 'DELIVER' }, { patch: { deliveryNote: note, deliveryFiles: files, deliveredAt: new Date() } });
    await notify(tx, order.buyerId, NotificationKind.ORDER, 'Your order was delivered', `${order.orderNumber} is ready for your review.`, `/orders/${orderId}`);
    return tx.order.findUnique({ where: { id: orderId } });
  });
}

export async function acceptOrder(orderId: string, userId: string) {
  return db.$transaction(async (tx) => {
    const order = await loadOrder(tx, orderId);
    assert(order.buyerId === userId, 'Only the buyer can accept the delivery');
    await commit(tx, order, { type: 'ACCEPT' }, { patch: { completedAt: new Date() }, releaseSideEffects: true });
    await notify(tx, order.sellerId, NotificationKind.ORDER, 'Order completed & paid 💸', `${order.orderNumber} was accepted. Funds have been released to you.`, `/orders/${orderId}`);
    return tx.order.findUnique({ where: { id: orderId } });
  });
}

export async function requestRevision(orderId: string, userId: string, message: string) {
  return db.$transaction(async (tx) => {
    const order = await loadOrder(tx, orderId);
    assert(order.buyerId === userId, 'Only the buyer can request a revision');
    await commit(tx, order, { type: 'REQUEST_REVISION' }, {});
    await tx.revisionRequest.create({ data: { orderId, message } });
    await notify(tx, order.sellerId, NotificationKind.ORDER, 'Revision requested', `The buyer requested a revision on ${order.orderNumber}.`, `/orders/${orderId}`);
    return tx.order.findUnique({ where: { id: orderId } });
  });
}

export async function cancelOrder(orderId: string, userId: string, role: Role, reason?: string) {
  return db.$transaction(async (tx) => {
    const order = await loadOrder(tx, orderId);
    assert(order.buyerId === userId || role === Role.ADMIN, 'Only the buyer or an admin can cancel');
    const wasFunded = order.paymentStatus === PaymentStatus.ESCROW_HELD;
    await commit(tx, order, { type: 'CANCEL', by: role === Role.ADMIN ? 'ADMIN' : 'BUYER' }, {
      patch: { cancelledAt: new Date(), disputeReason: reason },
      refundSideEffects: wasFunded,
    });
    const other = userId === order.buyerId ? order.sellerId : order.buyerId;
    await notify(tx, other, NotificationKind.ORDER, 'Order cancelled', `${order.orderNumber} was cancelled${wasFunded ? ' and refunded' : ''}.`, `/orders/${orderId}`);
    return tx.order.findUnique({ where: { id: orderId } });
  });
}

export async function disputeOrder(orderId: string, userId: string, reason: string) {
  return db.$transaction(async (tx) => {
    const order = await loadOrder(tx, orderId);
    assert(order.buyerId === userId || order.sellerId === userId, 'Only a participant can dispute');
    await commit(tx, order, { type: 'DISPUTE', by: order.buyerId === userId ? 'BUYER' : 'SELLER' }, {
      patch: { disputedAt: new Date(), disputeReason: reason },
    });
    const other = userId === order.buyerId ? order.sellerId : order.buyerId;
    await notify(tx, other, NotificationKind.ORDER, 'Order disputed', `${order.orderNumber} was opened for dispute. An admin will review.`, `/orders/${orderId}`);
    return tx.order.findUnique({ where: { id: orderId } });
  });
}

export async function resolveDispute(orderId: string, resolution: 'RELEASE' | 'REFUND') {
  return db.$transaction(async (tx) => {
    const order = await loadOrder(tx, orderId);
    await commit(tx, order, { type: 'RESOLVE_DISPUTE', resolution }, {
      patch: resolution === 'RELEASE' ? { completedAt: new Date() } : { cancelledAt: new Date() },
      releaseSideEffects: resolution === 'RELEASE',
      refundSideEffects: resolution === 'REFUND',
    });
    for (const uid of [order.buyerId, order.sellerId]) {
      await notify(tx, uid, NotificationKind.ORDER, 'Dispute resolved', `${order.orderNumber}: an admin ${resolution === 'RELEASE' ? 'released funds to the seller' : 'refunded the buyer'}.`, `/orders/${orderId}`);
    }
    return tx.order.findUnique({ where: { id: orderId } });
  });
}

// ── Reads ──

export async function getOrderForUser(orderId: string, userId: string, role: Role) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      gig: { select: { id: true, title: true, slug: true, images: true, platform: true } },
      buyer: { select: { id: true, name: true, avatarUrl: true } },
      seller: { select: { id: true, name: true, avatarUrl: true } },
      payment: true,
      review: true,
      revisionRequests: { orderBy: { createdAt: 'asc' } },
      conversation: { select: { id: true } },
    },
  });
  if (!order) throw errors.notFound('Order not found');
  if (role !== Role.ADMIN && order.buyerId !== userId && order.sellerId !== userId) {
    throw errors.forbidden('You do not have access to this order');
  }
  return order;
}

export async function listOrdersForUser(userId: string, role: Role, as: 'buyer' | 'seller' | 'all') {
  const where =
    role === Role.ADMIN && as === 'all'
      ? {}
      : as === 'seller'
        ? { sellerId: userId }
        : as === 'buyer'
          ? { buyerId: userId }
          : { OR: [{ buyerId: userId }, { sellerId: userId }] };
  const orders = await db.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      gig: { select: { title: true, slug: true, images: true, platform: true } },
      buyer: { select: { id: true, name: true, avatarUrl: true } },
      seller: { select: { id: true, name: true, avatarUrl: true } },
    },
  });
  // `gig.images` is a Json column; coerce to string[] for the OrderList shape.
  return orders.map((o) => ({ ...o, gig: { ...o.gig, images: strArray(o.gig.images) } }));
}

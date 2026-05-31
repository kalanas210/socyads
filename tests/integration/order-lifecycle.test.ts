/**
 * Integration test for the order/escrow service against a real database.
 * Self-skips cleanly when no DATABASE_URL is reachable, so `pnpm test` stays
 * green in any environment.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { randomBytes } from 'node:crypto';
import { db } from '@/lib/db';
import {
  createOrder,
  markOrderPaid,
  submitRequirements,
  deliverOrder,
  acceptOrder,
} from '@/lib/services/order-service';
import { splitCommission } from '@/lib/money';

let dbReachable = false;
try {
  await db.$queryRaw`SELECT 1`;
  dbReachable = true;
} catch {
  // eslint-disable-next-line no-console
  console.warn('[integration] DB unreachable — skipping order-lifecycle test');
}

const suite = dbReachable ? describe : describe.skip;
const rid = randomBytes(4).toString('hex');
const bps = Number(process.env.PLATFORM_COMMISSION_BPS ?? 1500);

suite('order lifecycle (integration)', () => {
  const ctx = { buyerId: '', sellerId: '', gigId: '', orderId: '' };

  it('runs the full escrow loop and writes an exact, balanced ledger', async () => {
    const seller = await db.user.create({
      data: { email: `it-seller-${rid}@test.dev`, name: 'IT Seller', referralCode: `ITS${rid.toUpperCase()}`, role: 'SELLER' },
    });
    ctx.sellerId = seller.id;
    await db.sellerProfile.create({
      data: { userId: seller.id, professionalTitle: 'Integration seller', applicationStatus: 'APPROVED' },
    });
    const buyer = await db.user.create({
      data: { email: `it-buyer-${rid}@test.dev`, name: 'IT Buyer', referralCode: `ITB${rid.toUpperCase()}`, role: 'BUYER' },
    });
    ctx.buyerId = buyer.id;
    const gig = await db.gig.create({
      data: {
        sellerId: seller.id,
        title: 'Integration test gig',
        slug: `it-gig-${rid}`,
        category: 'Cricket',
        platform: 'YOUTUBE',
        description: 'integration',
        status: 'ACTIVE',
        packages: {
          create: [{ tier: 'BASIC', title: 'Basic', description: 'b', priceCents: 10_000, deliveryDays: 3, revisions: 1, features: [] }],
        },
      },
    });
    ctx.gigId = gig.id;

    // create → unpaid
    const order = await createOrder(buyer.id, gig.id, 'BASIC');
    ctx.orderId = order.id;
    expect(order.paymentStatus).toBe('UNPAID');
    expect(order.status).toBe('PENDING_REQUIREMENTS');

    // pay → escrow held
    await db.$transaction((tx) => markOrderPaid(tx, order.id));
    expect((await db.order.findUnique({ where: { id: order.id } }))!.paymentStatus).toBe('ESCROW_HELD');

    // requirements → in progress
    await submitRequirements(order.id, buyer.id, 'Please make it energetic');
    expect((await db.order.findUnique({ where: { id: order.id } }))!.status).toBe('IN_PROGRESS');

    // deliver → delivered
    await deliverOrder(order.id, seller.id, 'Done!', ['https://x/v.mp4']);
    expect((await db.order.findUnique({ where: { id: order.id } }))!.status).toBe('DELIVERED');

    // accept → completed + released
    await acceptOrder(order.id, buyer.id);
    const final = await db.order.findUnique({ where: { id: order.id } });
    expect(final!.status).toBe('COMPLETED');
    expect(final!.paymentStatus).toBe('RELEASED');

    const split = splitCommission(10_000, bps);
    expect(final!.sellerEarningsCents).toBe(split.netCents);

    const ledger = await db.ledgerEntry.findMany({ where: { orderId: order.id } });
    const release = ledger.find((l) => l.kind === 'ESCROW_RELEASE');
    const commission = ledger.find((l) => l.kind === 'COMMISSION');
    expect(release!.amountCents).toBe(split.netCents);
    expect(commission!.amountCents).toBe(split.commissionCents);
    expect((release!.amountCents ?? 0) + (commission!.amountCents ?? 0)).toBe(10_000);
  });

  it('rejects an illegal transition (accept before delivery)', async () => {
    const buyer = await db.user.create({
      data: { email: `it-buyer2-${rid}@test.dev`, name: 'IT Buyer2', referralCode: `ITC${rid.toUpperCase()}`, role: 'BUYER' },
    });
    const order = await createOrder(buyer.id, ctx.gigId, 'BASIC');
    await db.$transaction((tx) => markOrderPaid(tx, order.id));
    await submitRequirements(order.id, buyer.id, 'reqs');
    await expect(acceptOrder(order.id, buyer.id)).rejects.toThrow();
    // cleanup this order + buyer
    await db.ledgerEntry.deleteMany({ where: { orderId: order.id } });
    await db.message.deleteMany({ where: { conversation: { orderId: order.id } } });
    await db.conversation.deleteMany({ where: { orderId: order.id } });
    await db.order.delete({ where: { id: order.id } });
    await db.notification.deleteMany({ where: { userId: buyer.id } });
    await db.user.delete({ where: { id: buyer.id } });
  });

  afterAll(async () => {
    if (!dbReachable || !ctx.orderId) return;
    try {
      await db.ledgerEntry.deleteMany({ where: { orderId: ctx.orderId } });
      await db.review.deleteMany({ where: { orderId: ctx.orderId } });
      await db.message.deleteMany({ where: { conversation: { orderId: ctx.orderId } } });
      await db.conversation.deleteMany({ where: { orderId: ctx.orderId } });
      await db.order.delete({ where: { id: ctx.orderId } });
      await db.gig.delete({ where: { id: ctx.gigId } });
      await db.sellerProfile.deleteMany({ where: { userId: ctx.sellerId } });
      await db.notification.deleteMany({ where: { userId: { in: [ctx.buyerId, ctx.sellerId] } } });
      await db.user.deleteMany({ where: { id: { in: [ctx.buyerId, ctx.sellerId] } } });
    } catch {
      /* best effort */
    }
  });
});

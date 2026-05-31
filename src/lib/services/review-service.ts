import { db } from '@/lib/db';
import { notify } from './notification-service';
import { errors } from '@/server/errors';
import { OrderStatus, NotificationKind } from '@prisma/client';

export async function createReview(
  authorId: string,
  orderId: string,
  rating: number,
  comment: string,
) {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) throw errors.notFound('Order not found');
  if (order.buyerId !== authorId) throw errors.forbidden('Only the buyer can review this order');
  if (order.status !== OrderStatus.COMPLETED) {
    throw errors.badRequest('You can review once the order is completed');
  }
  const existing = await db.review.findUnique({ where: { orderId } });
  if (existing) throw errors.conflict('You already reviewed this order');

  return db.$transaction(async (tx) => {
    const review = await tx.review.create({
      data: { orderId, authorId, targetId: order.sellerId, gigId: order.gigId, rating, comment },
    });

    const gigAgg = await tx.review.aggregate({
      where: { gigId: order.gigId },
      _avg: { rating: true },
      _count: true,
    });
    await tx.gig.update({
      where: { id: order.gigId },
      data: { rating: Math.round((gigAgg._avg.rating ?? 0) * 10) / 10, reviewCount: gigAgg._count },
    });

    const sellerAgg = await tx.review.aggregate({
      where: { targetId: order.sellerId },
      _avg: { rating: true },
      _count: true,
    });
    await tx.sellerProfile.update({
      where: { userId: order.sellerId },
      data: { rating: Math.round((sellerAgg._avg.rating ?? 0) * 10) / 10, ratingCount: sellerAgg._count },
    });

    await notify(tx, order.sellerId, NotificationKind.REVIEW, 'New review received', `You received a ${rating}★ review on ${order.orderNumber}.`, `/orders/${orderId}`);
    return review;
  });
}

export async function listReviews(params: { gigId?: string; creatorId?: string }) {
  return db.review.findMany({
    where: { gigId: params.gigId, targetId: params.creatorId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { author: { select: { name: true, avatarUrl: true } } },
  });
}

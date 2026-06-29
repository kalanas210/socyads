/**
 * Payment orchestration. createCheckout asks the configured provider for a
 * hosted-checkout session and records a Payment row. processWebhook verifies the
 * signature (provider adapter), is idempotent (per event id + idempotent
 * markOrderPaid), and funds the order's escrow on a 'paid' event.
 */
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { getPaymentProvider } from '@/lib/adapters/payments';
import { MockPaymentProvider } from '@/lib/adapters/payments/mock';
import type { VerifyWebhookInput } from '@/lib/adapters/payments/types';
import { markOrderPaid } from './order-service';
import { errors } from '@/server/errors';
import { strArray } from '@/lib/json';
import { PaymentState } from '@prisma/client';

export async function createCheckoutForOrder(orderId: string, buyer: { email: string; name: string }) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { gig: { select: { title: true, slug: true } } },
  });
  if (!order) throw errors.notFound('Order not found');

  const provider = getPaymentProvider();
  const session = await provider.createCheckout({
    orderId,
    purpose: 'order',
    amountCents: order.amountCents,
    currency: order.currency,
    description: `CreatorHub order ${order.orderNumber} - ${order.gig.title}`,
    customerEmail: buyer.email,
    customerName: buyer.name,
    returnUrl: `${env.APP_URL}/orders/${orderId}?paid=1`,
    cancelUrl: `${env.APP_URL}/gig/${order.gig.slug}`,
  });

  await db.payment.upsert({
    where: { orderId },
    create: {
      orderId,
      provider: session.provider,
      providerRef: session.providerRef,
      checkoutUrl: session.checkoutUrl,
      amountCents: order.amountCents,
      currency: order.currency,
      state: PaymentState.CREATED,
    },
    update: {
      provider: session.provider,
      providerRef: session.providerRef,
      checkoutUrl: session.checkoutUrl,
      state: PaymentState.CREATED,
    },
  });

  return session;
}

export async function processWebhook(providerName: string, input: VerifyWebhookInput) {
  const provider = getPaymentProvider(providerName);
  const event = await provider.verifyWebhook(input);
  if (!event) throw errors.badRequest('Invalid webhook signature');

  const payment = await db.payment.findFirst({
    where: { provider: providerName, providerRef: event.providerRef },
  });
  if (!payment) return { handled: false as const };

  // Idempotency by event id. `processedEventIds` is a Json array column; append
  // by writing the full array (MySQL/Prisma has no scalar-list `push`).
  const processedEventIds = strArray(payment.processedEventIds);
  if (processedEventIds.includes(event.eventId)) {
    return { handled: true as const, idempotent: true };
  }
  await db.payment.update({
    where: { id: payment.id },
    data: { processedEventIds: [...processedEventIds, event.eventId] },
  });

  if (event.type === 'paid') {
    await db.$transaction(async (tx) => {
      await markOrderPaid(tx, payment.orderId);
    });
  } else if (event.type === 'failed') {
    await db.payment.update({ where: { id: payment.id }, data: { state: PaymentState.FAILED } });
  } else if (event.type === 'refunded') {
    await db.payment.update({ where: { id: payment.id }, data: { state: PaymentState.REFUNDED } });
  }
  return { handled: true as const };
}

/** Dev-only: the mock checkout page confirms here; we sign + replay a webhook. */
export async function confirmMockPayment(orderId: string, outcome: 'paid' | 'failed') {
  const body = JSON.stringify({
    eventId: `mock_evt_${orderId}_${outcome}`,
    providerRef: `mock_${orderId}`,
    type: outcome,
    currency: env.DEFAULT_CURRENCY,
  });
  const signature = MockPaymentProvider.sign(body);
  return processWebhook('mock', { rawBody: body, headers: { 'x-mock-signature': signature } });
}

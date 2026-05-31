import { z } from 'zod';
import { withAuth, ok, parseBody, parseQuery } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { createOrderSchema } from '@/lib/validation/order';
import { createOrder, listOrdersForUser } from '@/lib/services/order-service';
import { createCheckoutForOrder } from '@/lib/services/payment-service';

export const GET = withAuth(async (req, session) => {
  const { as } = parseQuery(req, z.object({ as: z.enum(['buyer', 'seller', 'all']).default('all') }));
  return ok(await listOrdersForUser(session.sub, session.role, as));
});

export const POST = withAuth(async (req, session) => {
  rateLimitOrThrow(`order:${session.sub}`, 20, 60_000);
  const { gigId, packageTier } = await parseBody(req, createOrderSchema);
  const order = await createOrder(session.sub, gigId, packageTier);
  const checkout = await createCheckoutForOrder(order.id, { email: session.email, name: session.name });
  return ok({ orderId: order.id, checkoutUrl: checkout.checkoutUrl }, 201);
});

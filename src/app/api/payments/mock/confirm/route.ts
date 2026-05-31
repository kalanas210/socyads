import { z } from 'zod';
import { withAuth, ok, parseBody } from '@/server/api';
import { errors } from '@/server/errors';
import { db } from '@/lib/db';
import { confirmMockPayment } from '@/lib/services/payment-service';

// Dev-only: the mock checkout page confirms payment here.
export const POST = withAuth(async (req, session) => {
  const { orderId, outcome } = await parseBody(
    req,
    z.object({ orderId: z.string().min(1), outcome: z.enum(['paid', 'failed']).default('paid') }),
  );
  const order = await db.order.findUnique({ where: { id: orderId }, select: { buyerId: true } });
  if (!order || order.buyerId !== session.sub) throw errors.forbidden();
  return ok(await confirmMockPayment(orderId, outcome));
});

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { format } from 'date-fns';
import { MessageSquare, Package, FileCheck2, AlertCircle } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { getOrderForUser } from '@/lib/services/order-service';
import { OrderActions, type Viewer } from './order-actions';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/order/order-status-badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatMoney, splitCommission } from '@/lib/money';
import { env } from '@/lib/env';
import { initials } from '@/lib/utils';
import { strArray } from '@/lib/json';
import { AppError } from '@/server/errors';
import { Role } from '@prisma/client';

export const metadata: Metadata = { title: 'Order' };
export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = (await getCurrentUser())!;
  let order;
  try {
    order = await getOrderForUser(id, user.id, user.role);
  } catch (err) {
    if (err instanceof AppError && (err.status === 404 || err.status === 403)) notFound();
    throw err;
  }

  const viewer: Viewer = user.role === Role.ADMIN ? 'admin' : order.buyerId === user.id ? 'buyer' : 'seller';
  const split = splitCommission(order.amountCents, env.PLATFORM_COMMISSION_BPS);
  const counterparty = viewer === 'seller' ? order.buyer : order.seller;
  const deliveryFiles = strArray(order.deliveryFiles);

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-muted-foreground">{order.orderNumber}</p>
          <h1 className="font-display text-xl font-bold">
            <Link href={`/gig/${order.gig.slug}`} className="hover:underline">
              {order.gig.title}
            </Link>
          </h1>
          <p className="text-sm text-muted-foreground">
            {order.packageTier} package · ordered {format(order.createdAt, 'PP')}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          {/* Actions */}
          <Card className="p-5">
            <h2 className="mb-3 font-display text-base font-semibold">Next steps</h2>
            <OrderActions
              order={{
                id: order.id,
                status: order.status,
                paymentStatus: order.paymentStatus,
                revisionCount: order.revisionCount,
                maxRevisions: order.maxRevisions,
                hasReview: !!order.review,
                checkoutUrl: order.payment?.checkoutUrl ?? null,
              }}
              viewer={viewer}
            />
          </Card>

          {/* Requirements */}
          {order.requirements && (
            <Card className="p-5">
              <h2 className="mb-2 flex items-center gap-2 font-display text-base font-semibold">
                <Package className="size-4 text-muted-foreground" /> Requirements
              </h2>
              <p className="whitespace-pre-line text-sm text-muted-foreground">{order.requirements}</p>
            </Card>
          )}

          {/* Delivery */}
          {order.deliveryNote || deliveryFiles.length > 0 ? (
            <Card className="border-success/30 bg-success/5 p-5">
              <h2 className="mb-2 flex items-center gap-2 font-display text-base font-semibold">
                <FileCheck2 className="size-4 text-success" /> Delivery
              </h2>
              {order.deliveryNote && <p className="text-sm text-muted-foreground">{order.deliveryNote}</p>}
              {deliveryFiles.length > 0 && (
                <div className="mt-3 space-y-1">
                  {deliveryFiles.map((f, i) => (
                    <a key={i} href={f} target="_blank" rel="noreferrer" className="block truncate text-sm font-medium text-primary hover:underline">
                      {f}
                    </a>
                  ))}
                </div>
              )}
            </Card>
          ) : null}

          {/* Revisions */}
          {order.revisionRequests.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-2 flex items-center gap-2 font-display text-base font-semibold">
                <AlertCircle className="size-4 text-warning-foreground" /> Revision requests
              </h2>
              <div className="space-y-2">
                {order.revisionRequests.map((r) => (
                  <div key={r.id} className="rounded-lg border bg-card p-3 text-sm">
                    <p className="text-muted-foreground">{r.message}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{format(r.createdAt, 'PPp')}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card className="p-5">
            <p className="text-xs font-medium text-muted-foreground">
              {viewer === 'seller' ? 'Buyer' : 'Seller'}
            </p>
            <div className="mt-2 flex items-center gap-3">
              <Avatar className="size-10">
                {counterparty.avatarUrl && <AvatarImage src={counterparty.avatarUrl} alt={counterparty.name} />}
                <AvatarFallback>{initials(counterparty.name)}</AvatarFallback>
              </Avatar>
              <span className="font-medium">{counterparty.name}</span>
            </div>
            {order.conversation && (
              <Button variant="outline" className="mt-4 w-full" asChild>
                <Link href={`/messages/${order.conversation.id}`}>
                  <MessageSquare className="size-4" /> Message
                </Link>
              </Button>
            )}
          </Card>

          <Card className="p-5">
            <p className="mb-3 text-xs font-medium text-muted-foreground">Escrow summary</p>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Order total</dt>
                <dd className="font-medium">{formatMoney(order.amountCents, order.currency)}</dd>
              </div>
              {viewer !== 'buyer' && (
                <>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Platform fee</dt>
                    <dd className="font-medium text-muted-foreground">
                      −{formatMoney(split.commissionCents, order.currency)}
                    </dd>
                  </div>
                  <Separator />
                  <div className="flex justify-between">
                    <dt className="font-medium">You receive</dt>
                    <dd className="font-display font-bold text-success">
                      {formatMoney(split.netCents, order.currency)}
                    </dd>
                  </div>
                </>
              )}
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">
              Funds are held in escrow and released to the seller when the buyer approves the delivery.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

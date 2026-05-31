import Link from 'next/link';
import Image from 'next/image';
import { formatDistanceToNow } from 'date-fns';
import { OrderStatus, PackageTier } from '@prisma/client';
import { OrderStatusBadge } from './order-status-badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PlatformIcon } from '@/components/platform-icon';
import { formatMoney } from '@/lib/money';
import { initials } from '@/lib/utils';
import type { Platform } from '@prisma/client';

export interface OrderListItem {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  packageTier: PackageTier;
  amountCents: number;
  currency: string;
  createdAt: Date;
  gig: { title: string; images: string[]; platform: Platform };
  buyer: { id: string; name: string; avatarUrl: string | null };
  seller: { id: string; name: string; avatarUrl: string | null };
}

export function OrderList({
  orders,
  perspective,
}: {
  orders: OrderListItem[];
  perspective: 'buyer' | 'seller' | 'admin';
}) {
  return (
    <div className="divide-y rounded-xl border bg-card">
      {orders.map((o) => {
        const other = perspective === 'seller' ? o.buyer : o.seller;
        return (
          <Link
            key={o.id}
            href={`/orders/${o.id}`}
            className="flex items-center gap-4 p-4 transition hover:bg-secondary/50"
          >
            <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-secondary">
              {o.gig.images[0] ? (
                <Image src={o.gig.images[0]} alt="" fill className="object-cover" sizes="48px" />
              ) : (
                <div className="grid h-full place-items-center">
                  <PlatformIcon platform={o.gig.platform} colored={false} className="size-5" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{o.gig.title}</p>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono">{o.orderNumber}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Avatar className="size-4">
                    {other.avatarUrl && <AvatarImage src={other.avatarUrl} alt={other.name} />}
                    <AvatarFallback className="text-[8px]">{initials(other.name)}</AvatarFallback>
                  </Avatar>
                  {other.name}
                </span>
              </div>
            </div>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{formatMoney(o.amountCents, o.currency)}</p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(o.createdAt, { addSuffix: true })}
              </p>
            </div>
            <OrderStatusBadge status={o.status} />
          </Link>
        );
      })}
    </div>
  );
}

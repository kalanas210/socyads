import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { listDisputes } from '@/lib/services/admin-service';
import { DisputeActions } from './dispute-actions';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { formatMoney } from '@/lib/money';

export const dynamic = 'force-dynamic';

export default async function AdminDisputesPage() {
  const disputes = await listDisputes();

  if (disputes.length === 0) {
    return <EmptyState icon={ShieldCheck} title="No open disputes" description="All orders are running smoothly." />;
  }

  return (
    <div className="space-y-4">
      {disputes.map((o) => (
        <Card key={o.id} className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Link href={`/orders/${o.id}`} className="font-medium hover:underline">
                {o.gig.title}
              </Link>
              <p className="font-mono text-xs text-muted-foreground">{o.orderNumber}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {o.buyer.name} (buyer) vs {o.seller.name} (seller) · {formatMoney(o.amountCents, o.currency)} in escrow
              </p>
            </div>
            <DisputeActions orderId={o.id} />
          </div>
          {o.disputeReason && (
            <div className="mt-3 rounded-lg bg-destructive/5 p-3 text-sm">
              <span className="font-medium">Reason: </span>
              <span className="text-muted-foreground">{o.disputeReason}</span>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

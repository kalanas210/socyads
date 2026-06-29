import Image from 'next/image';
import { CheckCircle2 } from 'lucide-react';
import { listGigsForModeration } from '@/lib/services/admin-service';
import { ModerationActions } from '@/components/admin/moderation-actions';
import { PlatformIcon, PLATFORM_LABEL } from '@/components/platform-icon';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { formatMoney } from '@/lib/money';
import { strArray } from '@/lib/json';

export const dynamic = 'force-dynamic';

export default async function AdminGigsPage() {
  const gigs = await listGigsForModeration();

  if (gigs.length === 0) {
    return <EmptyState icon={CheckCircle2} title="Nothing to moderate" description="No gigs are awaiting review." />;
  }

  return (
    <div className="space-y-4">
      {gigs.map((g) => {
        const fromPrice = g.packages.length ? Math.min(...g.packages.map((p) => p.priceCents)) : 0;
        const imgs = strArray(g.images);
        return (
          <Card key={g.id} className="p-5">
            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-lg bg-secondary sm:w-40">
                {imgs[0] ? (
                  <Image src={imgs[0]} alt="" fill className="object-cover" sizes="160px" />
                ) : (
                  <div className="grid h-full place-items-center">
                    <PlatformIcon platform={g.platform} colored={false} className="size-8" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{g.title}</p>
                  <Badge variant="secondary">
                    <PlatformIcon platform={g.platform} className="size-3" /> {PLATFORM_LABEL[g.platform]}
                  </Badge>
                  <Badge variant="muted">{g.category}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  by {g.seller.name} · from {formatMoney(fromPrice)}
                </p>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{g.description}</p>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <ModerationActions endpoint={`/api/admin/gigs/${g.id}`} rejectValue="DENY" rejectLabel="Deny" />
            </div>
          </Card>
        );
      })}
    </div>
  );
}

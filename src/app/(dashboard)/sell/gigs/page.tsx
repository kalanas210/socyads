import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Megaphone, Star, Eye, ShoppingBag } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { listSellerGigs } from '@/lib/services/gig-service';
import { GigStatusBadge } from '@/components/gig/gig-status-badge';
import { GigActions } from './gig-actions';
import { BoostButton } from './boost-button';
import { PlatformIcon } from '@/components/platform-icon';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatMoney } from '@/lib/money';
import { env } from '@/lib/env';
import { strArray } from '@/lib/json';

export const metadata: Metadata = { title: 'My gigs' };
export const dynamic = 'force-dynamic';

export default async function SellerGigsPage() {
  const user = (await getCurrentUser())!;
  const gigs = await listSellerGigs(user.id);

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">My gigs</h1>
        <Button asChild>
          <Link href="/sell/gigs/new">
            <Plus className="size-4" /> Create gig
          </Link>
        </Button>
      </div>

      {gigs.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No gigs yet"
          description="Create your first gig to start receiving orders from brands."
          action={
            <Button asChild>
              <Link href="/sell/gigs/new">Create a gig</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {gigs.map((g) => {
            const fromPrice = g.packages.length ? Math.min(...g.packages.map((p) => p.priceCents)) : 0;
            const imgs = strArray(g.images);
            return (
              <Card key={g.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-secondary">
                  {imgs[0] ? (
                    <Image src={imgs[0]} alt="" fill className="object-cover" sizes="64px" />
                  ) : (
                    <div className="grid h-full place-items-center">
                      <PlatformIcon platform={g.platform} colored={false} className="size-6" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {g.status === 'ACTIVE' ? (
                      <Link href={`/gig/${g.slug}`} className="truncate font-medium hover:underline">
                        {g.title}
                      </Link>
                    ) : (
                      <span className="truncate font-medium">{g.title}</span>
                    )}
                    <GigStatusBadge status={g.status} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Star className="size-3 fill-warning text-warning" /> {g.rating > 0 ? g.rating.toFixed(1) : '-'} ({g.reviewCount})</span>
                    <span className="inline-flex items-center gap-1"><Eye className="size-3" /> {g.views}</span>
                    <span className="inline-flex items-center gap-1"><ShoppingBag className="size-3" /> {g._count.orders} orders</span>
                    <span>From {formatMoney(fromPrice)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {g.status === 'ACTIVE' && <BoostButton gigId={g.id} pointsPerDay={env.BOOST_POINT_COST_PER_DAY} />}
                  <GigActions id={g.id} status={g.status} />
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchX } from 'lucide-react';
import { listGigs, type GigListParams } from '@/lib/services/gig-service';
import { GigCard } from '@/components/gig/gig-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Suspense } from 'react';
import { ExploreFilters, SortSelect } from './filters';
import type { Platform, VerificationTier } from '@prisma/client';

export const metadata: Metadata = { title: 'Explore creators & gigs' };
export const dynamic = 'force-dynamic';

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function parse(sp: SP): GigListParams {
  const minDollars = one(sp.minPrice);
  const maxDollars = one(sp.maxPrice);
  return {
    q: one(sp.q),
    category: one(sp.category),
    platform: one(sp.platform) as Platform | undefined,
    tier: one(sp.tier) as VerificationTier | undefined,
    sort: (one(sp.sort) as GigListParams['sort']) ?? 'relevance',
    minPriceCents: minDollars ? Math.round(Number(minDollars) * 100) : undefined,
    maxPriceCents: maxDollars ? Math.round(Number(maxDollars) * 100) : undefined,
    page: one(sp.page) ? Number(one(sp.page)) : 1,
    pageSize: 12,
  };
}

function pageHref(sp: SP, page: number): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const val = one(v);
    if (val && k !== 'page') params.set(k, val);
  }
  params.set('page', String(page));
  return `/explore?${params.toString()}`;
}

export default async function ExplorePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const params = parse(sp);
  const { items, total, page, pageSize } = await listGigs(params);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const q = one(sp.q);

  return (
    <div className="container-tight py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">
            {q ? `Results for “${q}”` : 'Explore creators'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {total} gig{total === 1 ? '' : 's'} available
          </p>
        </div>
        <Suspense>
          <SortSelect />
        </Suspense>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <Suspense>
          <ExploreFilters />
        </Suspense>

        <div>
          {items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No gigs match your filters"
              description="Try widening your budget, switching platform, or clearing filters."
              action={
                <Button variant="outline" asChild>
                  <Link href="/explore">Clear filters</Link>
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((gig) => (
                  <GigCard key={gig.id} gig={gig} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} asChild={page > 1}>
                    {page > 1 ? <Link href={pageHref(sp, page - 1)}>Previous</Link> : <span>Previous</span>}
                  </Button>
                  <span className="px-2 text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} asChild={page < totalPages}>
                    {page < totalPages ? <Link href={pageHref(sp, page + 1)}>Next</Link> : <span>Next</span>}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

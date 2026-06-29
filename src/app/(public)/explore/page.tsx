import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchX, ArrowLeft, ArrowRight } from 'lucide-react';
import { listGigs, type GigListParams } from '@/lib/services/gig-service';
import { GigCard } from '@/components/gig/gig-card';
import { Button } from '@/components/ui/button';
import { SearchBar } from '@/components/layout/search-bar';
import { Eyebrow } from '@/components/marketing/section';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';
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
    <div className="container-tight py-12 lg:py-16">
      {/* Editorial header: left-weighted, Fraunces, with inline search */}
      <Reveal>
        <header className="border-b border-border/70 pb-10">
          <Eyebrow>The marketplace</Eyebrow>
          <div className="mt-5 grid items-end gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <h1 className="text-balance font-display text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl">
              {q ? (
                <>
                  Results for <span className="italic text-primary">{q}</span>
                </>
              ) : (
                <>
                  Find a creator whose audience is{' '}
                  <span className="italic text-primary">verified</span>.
                </>
              )}
            </h1>
            <div className="lg:pb-1">
              <SearchBar placeholder="Try cricket YouTuber under $500" />
            </div>
          </div>
        </header>
      </Reveal>

      {/* Meta row: result count + sort, on a hairline */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 py-4">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{total}</span> gig
          {total === 1 ? '' : 's'} available
        </p>
        <Suspense>
          <SortSelect />
        </Suspense>
      </div>

      <div className="grid gap-10 pt-10 lg:grid-cols-[240px_1fr] lg:gap-12">
        <Suspense>
          <ExploreFilters />
        </Suspense>

        <div className="min-w-0">
          {items.length === 0 ? (
            <Reveal>
              <div className="bg-grid relative overflow-hidden rounded-xl border border-border bg-card/30 px-8 py-20 text-center">
                <div className="relative mx-auto max-w-md">
                  <SearchX className="mx-auto size-7 text-muted-foreground" aria-hidden />
                  <h2 className="mt-5 font-display text-2xl font-medium tracking-tight">
                    No gigs match your filters
                  </h2>
                  <p className="mx-auto mt-3 max-w-sm text-pretty leading-relaxed text-muted-foreground">
                    Try widening your budget, switching platform, or clearing the filters to see every
                    verified creator.
                  </p>
                  <Button className="mt-7" variant="outline" asChild>
                    <Link href="/explore">Clear filters</Link>
                  </Button>
                </div>
              </div>
            </Reveal>
          ) : (
            <>
              <Stagger
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
                gap={0.05}
              >
                {items.map((gig) => (
                  <StaggerItem key={gig.id}>
                    <GigCard gig={gig} />
                  </StaggerItem>
                ))}
              </Stagger>

              {totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="mt-12 flex items-center justify-between border-t border-border/70 pt-6"
                >
                  <Button variant="outline" size="sm" disabled={page <= 1} asChild={page > 1}>
                    {page > 1 ? (
                      <Link href={pageHref(sp, page - 1)}>
                        <ArrowLeft className="size-4" /> Previous
                      </Link>
                    ) : (
                      <span>
                        <ArrowLeft className="size-4" /> Previous
                      </span>
                    )}
                  </Button>
                  <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    asChild={page < totalPages}
                  >
                    {page < totalPages ? (
                      <Link href={pageHref(sp, page + 1)}>
                        Next <ArrowRight className="size-4" />
                      </Link>
                    ) : (
                      <span>
                        Next <ArrowRight className="size-4" />
                      </span>
                    )}
                  </Button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

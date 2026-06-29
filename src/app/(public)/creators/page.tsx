import type { Metadata } from 'next';
import Link from 'next/link';
import { Users } from 'lucide-react';
import { listCreators } from '@/lib/services/gig-service';
import { CreatorCard } from '@/components/creator/creator-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Eyebrow } from '@/components/marketing/section';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';
import { CATEGORIES } from '@/lib/validation/common';
import { cn } from '@/lib/utils';
import { strArray } from '@/lib/json';

export const metadata: Metadata = { title: 'Creators' };
export const dynamic = 'force-dynamic';

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function CreatorsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const category = one(sp.category);
  const profiles = await listCreators(category);

  const creators = profiles.map((p) => ({
    userId: p.user.id,
    name: p.user.name,
    avatarUrl: p.user.avatarUrl,
    title: p.professionalTitle,
    location: p.location,
    rating: p.rating,
    ratingCount: p.ratingCount,
    categories: strArray(p.categories),
    accounts: p.socialAccounts.map((a) => ({
      platform: a.platform,
      claimedFollowers: a.claimedFollowers,
      verifiedFollowers: a.verifiedFollowers,
      verificationTier: a.verificationTier,
    })),
  }));

  return (
    <>
      {/* Editorial header: asymmetric, left-weighted */}
      <section className="border-b border-border/70">
        <div className="container-tight grid gap-10 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:py-20">
          <Reveal>
            <Eyebrow>The directory</Eyebrow>
            <h1 className="mt-6 text-balance font-display text-[2.4rem] font-medium leading-[1.04] tracking-tight sm:text-5xl lg:text-[3.5rem]">
              Creators whose audience is{' '}
              <span className="italic text-primary">genuinely verified</span>.
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              Browse social media creators across every niche, each with audience numbers we have
              independently confirmed. No inflated counts, no guesswork.
            </p>
          </Reveal>

          <Reveal delay={0.08} className="lg:pb-1">
            <dl className="grid grid-cols-2 divide-x divide-border/70 border-y border-border/70">
              <div className="py-5 pr-4">
                <dt className="font-display text-3xl font-medium tracking-tight">
                  {creators.length}
                </dt>
                <dd className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                  {category ? category : 'Listed'} creators
                </dd>
              </div>
              <div className="py-5 pl-4">
                <dt className="font-display text-3xl font-medium tracking-tight">{CATEGORIES.length}</dt>
                <dd className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                  Niches covered
                </dd>
              </div>
            </dl>
          </Reveal>
        </div>
      </section>

      {/* Category filter: a quiet typographic rail, hairline chips */}
      <section className="border-b border-border/70">
        <div className="container-tight py-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-baseline sm:gap-8">
            <span className="shrink-0 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
              Filter by niche
            </span>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/creators"
                className={cn(
                  'rounded-md border px-3.5 py-1.5 text-sm transition-colors',
                  !category
                    ? 'border-primary/60 bg-primary/10 text-primary'
                    : 'border-border text-foreground/80 hover:border-foreground/30 hover:text-primary',
                )}
              >
                All
              </Link>
              {CATEGORIES.map((c) => (
                <Link
                  key={c}
                  href={`/creators?category=${encodeURIComponent(c)}`}
                  className={cn(
                    'rounded-md border px-3.5 py-1.5 text-sm transition-colors',
                    category === c
                      ? 'border-primary/60 bg-primary/10 text-primary'
                      : 'border-border text-foreground/80 hover:border-foreground/30 hover:text-primary',
                  )}
                >
                  {c}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Results */}
      <section className="container-tight py-16">
        {creators.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No creators here yet"
            description="Try a different niche, or clear the filter to see everyone."
          />
        ) : (
          <>
            <Reveal>
              <div className="flex items-baseline justify-between border-b border-border/70 pb-4">
                <h2 className="font-display text-xl font-medium tracking-tight">
                  {category ? category : 'All'} creators
                </h2>
                <span className="text-sm text-muted-foreground">
                  {creators.length} {creators.length === 1 ? 'result' : 'results'}
                </span>
              </div>
            </Reveal>
            <Stagger
              className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
              gap={0.05}
            >
              {creators.map((c) => (
                <StaggerItem key={c.userId}>
                  <CreatorCard creator={c} />
                </StaggerItem>
              ))}
            </Stagger>
          </>
        )}
      </section>
    </>
  );
}

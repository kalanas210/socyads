import type { Metadata } from 'next';
import Link from 'next/link';
import { Users } from 'lucide-react';
import { listCreators } from '@/lib/services/gig-service';
import { CreatorCard } from '@/components/creator/creator-card';
import { EmptyState } from '@/components/ui/empty-state';
import { CATEGORIES } from '@/lib/validation/common';
import { cn } from '@/lib/utils';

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
    categories: p.categories,
    accounts: p.socialAccounts.map((a) => ({
      platform: a.platform,
      claimedFollowers: a.claimedFollowers,
      verifiedFollowers: a.verifiedFollowers,
      verificationTier: a.verificationTier,
    })),
  }));

  return (
    <div className="container-tight py-8">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Verified creators</h1>
        <p className="text-sm text-muted-foreground">
          Browse creators with genuinely-verified audiences across every niche.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap gap-1.5">
        <Link
          href="/creators"
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-medium transition',
            !category ? 'border-primary bg-primary/10 text-primary' : 'hover:border-primary/40',
          )}
        >
          All
        </Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c}
            href={`/creators?category=${encodeURIComponent(c)}`}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-medium transition',
              category === c ? 'border-primary bg-primary/10 text-primary' : 'hover:border-primary/40',
            )}
          >
            {c}
          </Link>
        ))}
      </div>

      {creators.length === 0 ? (
        <EmptyState icon={Users} title="No creators here yet" description="Try a different category." />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((c) => (
            <CreatorCard key={c.userId} creator={c} />
          ))}
        </div>
      )}
    </div>
  );
}

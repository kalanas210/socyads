import type { Metadata } from 'next';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { listFavorites } from '@/lib/services/favorite-service';
import { GigCard } from '@/components/gig/gig-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Favorites' };
export const dynamic = 'force-dynamic';

export default async function FavoritesPage() {
  const user = (await getCurrentUser())!;
  const gigs = await listFavorites(user.id);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-6 font-display text-2xl font-bold">Saved gigs</h1>
      {gigs.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No saved gigs yet"
          description="Tap “Save” on any gig to keep it here for later."
          action={
            <Button asChild>
              <Link href="/explore">Explore gigs</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {gigs.map((g) => (
            <GigCard key={g.id} gig={g} />
          ))}
        </div>
      )}
    </div>
  );
}

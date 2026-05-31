import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { MapPin, Calendar, Star, CheckCircle2, ShoppingBag } from 'lucide-react';
import { getCreatorById } from '@/lib/services/gig-service';
import { GigCard } from '@/components/gig/gig-card';
import { SocialAccounts } from '@/components/verification/social-accounts';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Rating } from '@/components/ui/rating';
import { formatMoney } from '@/lib/money';
import { initials } from '@/lib/utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const creator = await getCreatorById(id);
  return { title: creator?.name ?? 'Creator' };
}

export default async function CreatorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const creator = await getCreatorById(id);
  if (!creator) notFound();

  const profile = creator.sellerProfile!;

  return (
    <div className="container-tight py-8">
      <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
        {/* Sidebar */}
        <div className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5 text-center">
            <Avatar className="mx-auto size-20">
              {creator.avatarUrl && <AvatarImage src={creator.avatarUrl} alt={creator.name} />}
              <AvatarFallback className="text-lg">{initials(creator.name)}</AvatarFallback>
            </Avatar>
            <h1 className="mt-3 font-display text-xl font-bold">{creator.name}</h1>
            <p className="text-sm text-muted-foreground">{profile.professionalTitle}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {profile.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3" /> {profile.location}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3" /> Joined {creator.createdAt.getFullYear()}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t pt-4 text-center">
              <div>
                <p className="font-display text-lg font-bold">
                  {profile.rating > 0 ? profile.rating.toFixed(1) : 'New'}
                </p>
                <p className="text-xs text-muted-foreground">{profile.ratingCount} reviews</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold">{profile.completedOrders}</p>
                <p className="text-xs text-muted-foreground">orders done</p>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <p className="mb-3 text-xs font-medium text-muted-foreground">Verified audience</p>
            <SocialAccounts accounts={profile.socialAccounts} />
          </Card>
        </div>

        {/* Main */}
        <div className="min-w-0 space-y-8">
          {profile.bio && (
            <section>
              <h2 className="mb-2 font-display text-lg font-semibold">About</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{profile.bio}</p>
              {profile.skills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {profile.skills.map((s) => (
                    <Badge key={s} variant="secondary">
                      {s}
                    </Badge>
                  ))}
                </div>
              )}
            </section>
          )}

          <section>
            <h2 className="mb-3 font-display text-lg font-semibold">
              Gigs by {creator.name} ({creator.gigCards.length})
            </h2>
            {creator.gigCards.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active gigs right now.</p>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {creator.gigCards.map((g) => (
                  <GigCard key={g.id} gig={g} />
                ))}
              </div>
            )}
          </section>

          {creator.reviewsReceived.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-lg font-semibold">Recent reviews</h2>
              <div className="space-y-3">
                {creator.reviewsReceived.map((r) => (
                  <div key={r.id} className="rounded-xl border p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          {r.author.avatarUrl && <AvatarImage src={r.author.avatarUrl} alt={r.author.name} />}
                          <AvatarFallback className="text-[10px]">{initials(r.author.name)}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">{r.author.name}</span>
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-sm">
                        <Star className="size-3.5 fill-warning text-warning" /> {r.rating}.0
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{r.comment}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      on {r.gig.title} · {formatDistanceToNow(r.createdAt, { addSuffix: true })}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { Star, MapPin, Calendar, ChevronRight, ShoppingBag } from 'lucide-react';
import { getGigBySlug } from '@/lib/services/gig-service';
import { getCurrentUser } from '@/lib/auth/session';
import { isFavorited } from '@/lib/services/favorite-service';
import { GigOrderPanel } from './order-panel';
import { FavoriteButton } from '@/components/gig/favorite-button';
import { SocialAccounts } from '@/components/verification/social-accounts';
import { VerificationBadge } from '@/components/verification-badge';
import { PlatformIcon, PLATFORM_LABEL } from '@/components/platform-icon';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Rating } from '@/components/ui/rating';
import { tierRank } from '@/lib/domain/verification';
import { initials } from '@/lib/utils';
import { VerificationTier } from '@prisma/client';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const gig = await getGigBySlug(slug);
  return { title: gig?.title ?? 'Gig' };
}

export default async function GigPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const gig = await getGigBySlug(slug);
  if (!gig) notFound();

  const user = await getCurrentUser();
  const favorited = user ? await isFavorited(user.id, gig.id) : false;

  const accounts = gig.seller.sellerProfile?.socialAccounts ?? [];
  const match = accounts.find((a) => a.platform === gig.platform);
  const headerTier =
    (match ?? accounts.slice().sort((a, b) => tierRank(b.verificationTier) - tierRank(a.verificationTier))[0])
      ?.verificationTier ?? VerificationTier.SELF_REPORTED;

  return (
    <div className="container-tight py-8">
      <nav className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/explore" className="hover:text-foreground">
          Explore
        </Link>
        <ChevronRight className="size-3.5" />
        <Link href={`/explore?category=${encodeURIComponent(gig.category)}`} className="hover:text-foreground">
          {gig.category}
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="truncate text-foreground">{PLATFORM_LABEL[gig.platform]}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Left */}
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold leading-snug sm:text-3xl">{gig.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link href={`/creators/${gig.seller.id}`} className="flex items-center gap-2">
              <Avatar className="size-7">
                {gig.seller.avatarUrl && <AvatarImage src={gig.seller.avatarUrl} alt={gig.seller.name} />}
                <AvatarFallback className="text-[10px]">{initials(gig.seller.name)}</AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium hover:underline">{gig.seller.name}</span>
            </Link>
            <VerificationBadge tier={headerTier} />
            <Rating value={gig.rating} count={gig.reviewCount} />
            <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
              <ShoppingBag className="size-3.5" /> {gig.orderCount} orders
            </span>
            <Badge variant="secondary">
              <PlatformIcon platform={gig.platform} className="size-3" />
              {PLATFORM_LABEL[gig.platform]}
            </Badge>
            <span className="ml-auto">
              <FavoriteButton gigId={gig.id} slug={gig.slug} initialFavorited={favorited} isAuthed={!!user} />
            </span>
          </div>

          {/* Gallery */}
          <div className="mt-6 overflow-hidden rounded-xl border">
            <div className="relative aspect-[16/9] bg-secondary">
              {gig.images[0] ? (
                <Image src={gig.images[0]} alt={gig.title} fill className="object-cover" sizes="(max-width:1024px) 100vw, 640px" priority />
              ) : (
                <div className="grid h-full place-items-center text-muted-foreground/40">
                  <PlatformIcon platform={gig.platform} colored={false} className="size-12" />
                </div>
              )}
            </div>
            {gig.images.length > 1 && (
              <div className="grid grid-cols-2 gap-px bg-border">
                {gig.images.slice(1, 3).map((src, i) => (
                  <div key={i} className="relative aspect-[16/7] bg-secondary">
                    <Image src={src} alt="" fill className="object-cover" sizes="320px" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* About */}
          <section className="mt-8">
            <h2 className="font-display text-lg font-semibold">About this gig</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {gig.description}
            </p>
            {gig.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {gig.tags.map((t) => (
                  <Badge key={t} variant="muted">
                    {t}
                  </Badge>
                ))}
              </div>
            )}
          </section>

          {/* Requirements */}
          {gig.requirements && (
            <section className="mt-6 rounded-xl border bg-card/40 p-5">
              <h2 className="font-display text-base font-semibold">What the seller needs from you</h2>
              <p className="mt-2 text-sm text-muted-foreground">{gig.requirements}</p>
            </section>
          )}

          {/* Seller */}
          <section className="mt-8">
            <h2 className="mb-3 font-display text-lg font-semibold">About the creator</h2>
            <div className="rounded-xl border p-5">
              <div className="flex items-start gap-4">
                <Avatar className="size-14">
                  {gig.seller.avatarUrl && <AvatarImage src={gig.seller.avatarUrl} alt={gig.seller.name} />}
                  <AvatarFallback>{initials(gig.seller.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <Link href={`/creators/${gig.seller.id}`} className="font-semibold hover:underline">
                    {gig.seller.name}
                  </Link>
                  <p className="text-sm text-muted-foreground">{gig.seller.sellerProfile?.professionalTitle}</p>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {gig.seller.sellerProfile?.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3" /> {gig.seller.sellerProfile.location}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3" /> Member since {gig.seller.createdAt.getFullYear()}
                    </span>
                  </div>
                </div>
              </div>
              {gig.seller.sellerProfile?.bio && (
                <p className="mt-4 text-sm text-muted-foreground">{gig.seller.sellerProfile.bio}</p>
              )}
              <Separator className="my-4" />
              <p className="mb-3 text-xs font-medium text-muted-foreground">Verified audience</p>
              <SocialAccounts accounts={accounts} />
            </div>
          </section>

          {/* Reviews */}
          <section className="mt-8">
            <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold">
              Reviews
              <span className="inline-flex items-center gap-1 text-base font-normal text-muted-foreground">
                <Star className="size-4 fill-warning text-warning" />
                {gig.rating > 0 ? gig.rating.toFixed(1) : '—'} ({gig.reviewCount})
              </span>
            </h2>
            {gig.reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">No reviews yet.</p>
            ) : (
              <div className="space-y-4">
                {gig.reviews.map((r) => (
                  <div key={r.id} className="rounded-xl border p-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-8">
                        {r.author.avatarUrl && <AvatarImage src={r.author.avatarUrl} alt={r.author.name} />}
                        <AvatarFallback className="text-[10px]">{initials(r.author.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{r.author.name}</p>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={i < r.rating ? 'size-3 fill-warning text-warning' : 'size-3 text-muted'}
                            />
                          ))}
                          <span className="ml-1 text-xs text-muted-foreground">
                            {formatDistanceToNow(r.createdAt, { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: order panel */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <GigOrderPanel
            gigId={gig.id}
            sellerId={gig.seller.id}
            slug={gig.slug}
            packages={gig.packages.map((p) => ({
              tier: p.tier,
              title: p.title,
              description: p.description,
              priceCents: p.priceCents,
              deliveryDays: p.deliveryDays,
              revisions: p.revisions,
              features: p.features,
            }))}
          />
        </div>
      </div>
    </div>
  );
}

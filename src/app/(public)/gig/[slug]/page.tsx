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
import { Rating } from '@/components/ui/rating';
import { Eyebrow } from '@/components/marketing/section';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';
import { tierRank } from '@/lib/domain/verification';
import { initials } from '@/lib/utils';
import { strArray } from '@/lib/json';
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

  const images = strArray(gig.images);
  const tags = strArray(gig.tags);
  const accounts = gig.seller.sellerProfile?.socialAccounts ?? [];
  const match = accounts.find((a) => a.platform === gig.platform);
  const headerTier =
    (match ?? accounts.slice().sort((a, b) => tierRank(b.verificationTier) - tierRank(a.verificationTier))[0])
      ?.verificationTier ?? VerificationTier.SELF_REPORTED;

  return (
    <div className="container-tight py-10 sm:py-14">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
        <Link href="/explore" className="transition-colors hover:text-foreground">
          Explore
        </Link>
        <ChevronRight className="size-3" />
        <Link
          href={`/explore?category=${encodeURIComponent(gig.category)}`}
          className="transition-colors hover:text-foreground"
        >
          {gig.category}
        </Link>
        <ChevronRight className="size-3" />
        <span className="truncate text-foreground/80">{PLATFORM_LABEL[gig.platform]}</span>
      </nav>

      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        {/* Left column */}
        <div className="min-w-0">
          {/* Title block */}
          <Reveal>
            <div className="flex items-start justify-between gap-4">
              <Eyebrow>{gig.category}</Eyebrow>
              <FavoriteButton
                gigId={gig.id}
                slug={gig.slug}
                initialFavorited={favorited}
                isAuthed={!!user}
              />
            </div>
            <h1 className="mt-5 text-balance font-display text-3xl font-medium leading-[1.08] tracking-tight sm:text-[2.6rem]">
              {gig.title}
            </h1>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-border/70 py-4 text-sm">
              <Link href={`/creators/${gig.seller.id}`} className="group flex items-center gap-2.5">
                <Avatar className="size-8">
                  {gig.seller.avatarUrl && (
                    <AvatarImage src={gig.seller.avatarUrl} alt={gig.seller.name} />
                  )}
                  <AvatarFallback className="text-[10px]">{initials(gig.seller.name)}</AvatarFallback>
                </Avatar>
                <span className="font-medium transition-colors group-hover:text-primary">
                  {gig.seller.name}
                </span>
              </Link>
              <VerificationBadge tier={headerTier} />
              <span className="hidden h-4 w-px bg-border/70 sm:block" aria-hidden />
              <Rating value={gig.rating} count={gig.reviewCount} />
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <ShoppingBag className="size-3.5" /> {gig.orderCount} orders
              </span>
              <Badge variant="secondary" className="ml-auto">
                <PlatformIcon platform={gig.platform} className="size-3" />
                {PLATFORM_LABEL[gig.platform]}
              </Badge>
            </div>
          </Reveal>

          {/* Gallery: one wide lead frame, hairline-split supporting frames */}
          <Reveal delay={0.05}>
            <figure className="mt-8">
              <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-border bg-secondary">
                {images[0] ? (
                  <Image
                    src={images[0]}
                    alt={gig.title}
                    fill
                    className="object-cover"
                    sizes="(max-width:1024px) 100vw, 640px"
                    priority
                  />
                ) : (
                  <div className="grid h-full place-items-center text-muted-foreground/30">
                    <PlatformIcon platform={gig.platform} colored={false} className="size-14" />
                  </div>
                )}
              </div>
              {images.length > 1 && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {images.slice(1, 3).map((src, i) => (
                    <div
                      key={i}
                      className="relative aspect-[16/9] overflow-hidden rounded-md border border-border bg-secondary"
                    >
                      <Image src={src} alt="" fill className="object-cover" sizes="320px" />
                    </div>
                  ))}
                </div>
              )}
            </figure>
          </Reveal>

          {/* About */}
          <Reveal>
            <section className="mt-14">
              <Eyebrow>About this gig</Eyebrow>
              <p className="mt-5 max-w-2xl whitespace-pre-line text-pretty text-base leading-relaxed text-muted-foreground">
                {gig.description}
              </p>
              {tags.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {tags.map((t) => (
                    <Badge key={t} variant="muted">
                      {t}
                    </Badge>
                  ))}
                </div>
              )}
            </section>
          </Reveal>

          {/* Requirements */}
          {gig.requirements && (
            <Reveal>
              <section className="mt-12 border-t border-border/70 pt-10">
                <Eyebrow>What the seller needs</Eyebrow>
                <p className="mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">
                  {gig.requirements}
                </p>
              </section>
            </Reveal>
          )}

          {/* Seller */}
          <Reveal>
            <section className="mt-12 border-t border-border/70 pt-10">
              <Eyebrow>About the creator</Eyebrow>
              <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-7">
                <Avatar className="size-16 shrink-0">
                  {gig.seller.avatarUrl && (
                    <AvatarImage src={gig.seller.avatarUrl} alt={gig.seller.name} />
                  )}
                  <AvatarFallback className="text-base">{initials(gig.seller.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/creators/${gig.seller.id}`}
                    className="font-display text-xl font-medium tracking-tight transition-colors hover:text-primary"
                  >
                    {gig.seller.name}
                  </Link>
                  {gig.seller.sellerProfile?.professionalTitle && (
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {gig.seller.sellerProfile.professionalTitle}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
                    {gig.seller.sellerProfile?.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-3.5" /> {gig.seller.sellerProfile.location}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="size-3.5" /> Member since{' '}
                      {gig.seller.createdAt.getFullYear()}
                    </span>
                  </div>
                  {gig.seller.sellerProfile?.bio && (
                    <p className="mt-4 max-w-xl text-pretty text-sm leading-relaxed text-muted-foreground">
                      {gig.seller.sellerProfile.bio}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-8 border-t border-border/70 pt-6">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  Verified audience
                </p>
                <div className="mt-4">
                  <SocialAccounts accounts={accounts} />
                </div>
              </div>
            </section>
          </Reveal>

          {/* Reviews */}
          <Reveal>
            <section className="mt-12 border-t border-border/70 pt-10">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <Eyebrow>Reviews</Eyebrow>
                <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Star className="size-4 fill-warning text-warning" />
                  <span className="font-semibold text-foreground">
                    {gig.rating > 0 ? gig.rating.toFixed(1) : 'New'}
                  </span>
                  ({gig.reviewCount})
                </span>
              </div>

              {gig.reviews.length === 0 ? (
                <p className="mt-6 text-sm text-muted-foreground">No reviews yet.</p>
              ) : (
                <Stagger className="mt-6 divide-y divide-border/70 border-y border-border/70" gap={0.05}>
                  {gig.reviews.map((r) => (
                    <StaggerItem key={r.id}>
                      <article className="flex gap-4 py-6">
                        <Avatar className="size-9 shrink-0">
                          {r.author.avatarUrl && (
                            <AvatarImage src={r.author.avatarUrl} alt={r.author.name} />
                          )}
                          <AvatarFallback className="text-[10px]">
                            {initials(r.author.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <p className="text-sm font-medium">{r.author.name}</p>
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={
                                    i < r.rating
                                      ? 'size-3 fill-warning text-warning'
                                      : 'size-3 text-muted'
                                  }
                                />
                              ))}
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(r.createdAt, { addSuffix: true })}
                            </span>
                          </div>
                          <p className="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">
                            {r.comment}
                          </p>
                        </div>
                      </article>
                    </StaggerItem>
                  ))}
                </Stagger>
              )}
            </section>
          </Reveal>
        </div>

        {/* Right: sticky order panel */}
        <div className="lg:sticky lg:top-24 lg:self-start">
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
              features: strArray(p.features),
            }))}
          />
        </div>
      </div>
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { MapPin, Calendar, Star, BadgeCheck, ArrowUpRight, Quote } from 'lucide-react';
import { getCreatorById } from '@/lib/services/gig-service';
import { GigCard } from '@/components/gig/gig-card';
import { SocialAccounts } from '@/components/verification/social-accounts';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Eyebrow } from '@/components/marketing/section';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';
import { initials, formatCompact } from '@/lib/utils';
import { strArray } from '@/lib/json';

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
  const skills = strArray(profile.skills);

  // Derived from existing socialAccounts data only, no new fetching.
  const accounts = profile.socialAccounts;
  const verifiedReach = accounts.reduce(
    (sum, a) => sum + (a.verifiedFollowers ?? a.claimedFollowers),
    0,
  );
  const verifiedCount = accounts.filter((a) => a.verifiedFollowers != null).length;

  const stats = [
    {
      v: formatCompact(verifiedReach),
      l: verifiedCount > 0 ? 'Verified reach' : 'Total reach',
    },
    {
      v: profile.rating > 0 ? profile.rating.toFixed(1) : 'New',
      l: `${profile.ratingCount} reviews`,
    },
    { v: String(profile.completedOrders), l: 'Orders done' },
    { v: String(creator.createdAt.getFullYear()), l: 'On CreatorHub' },
  ];

  return (
    <>
      {/* Header: asymmetric editorial masthead, left-weighted */}
      <section className="border-b border-border/70">
        <div className="container-tight grid items-start gap-10 py-14 lg:grid-cols-[1.35fr_0.65fr] lg:py-20">
          <Reveal>
            <Eyebrow>Verified creator</Eyebrow>

            <div className="mt-7 flex items-start gap-5 sm:gap-7">
              <Avatar className="size-20 shrink-0 border border-border sm:size-24">
                {creator.avatarUrl && <AvatarImage src={creator.avatarUrl} alt={creator.name} />}
                <AvatarFallback className="font-display text-2xl">
                  {initials(creator.name)}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0">
                <h1 className="text-balance font-display text-[2.1rem] font-medium leading-[1.04] tracking-tight sm:text-5xl">
                  {creator.name}
                </h1>
                {profile.professionalTitle && (
                  <p className="mt-2 text-lg leading-relaxed text-muted-foreground">
                    {profile.professionalTitle}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
                  {profile.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5" /> {profile.location}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="size-3.5" /> Joined {creator.createdAt.getFullYear()}
                  </span>
                  {verifiedCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-success">
                      <BadgeCheck className="size-3.5" /> {verifiedCount} verified{' '}
                      {verifiedCount === 1 ? 'account' : 'accounts'}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button variant="brand" asChild>
                <Link href="#gigs">
                  View work <ArrowUpRight className="size-4" />
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/explore">Browse all creators</Link>
              </Button>
            </div>

            {/* Stat rail: hairline-divided, not boxed cards */}
            <dl className="mt-12 grid max-w-2xl grid-cols-2 gap-px overflow-hidden border border-border/70 bg-border/70 sm:grid-cols-4">
              {stats.map((s) => (
                <div key={s.l} className="bg-background px-5 py-5">
                  <dt className="font-display text-2xl font-medium tracking-tight">{s.v}</dt>
                  <dd className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    {s.l}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>

          {/* Bio + skills: quiet right column */}
          <Reveal delay={0.08} className="lg:pt-12">
            {profile.bio ? (
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground/70">
                  About
                </p>
                <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
                  {profile.bio}
                </p>
              </div>
            ) : null}

            {skills.length > 0 && (
              <div className={profile.bio ? 'mt-8' : ''}>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground/70">
                  Skills
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <Badge key={s} variant="secondary" className="rounded-md">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* Verified audience: full-width editorial band */}
      <section className="border-b border-border/70 bg-card/30">
        <div className="container-tight grid gap-10 py-16 lg:grid-cols-[0.85fr_1.15fr] lg:py-20">
          <Reveal>
            <Eyebrow>Audience, confirmed</Eyebrow>
            <h2 className="mt-5 text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
              Where {creator.name.split(' ')[0]} reaches an{' '}
              <span className="italic text-primary">audience</span>
            </h2>
            <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted-foreground">
              Every connected account is graded by how its numbers were confirmed, so you always know
              which reach is independently verified and which is self reported.
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <SocialAccounts accounts={accounts} />
          </Reveal>
        </div>
      </section>

      {/* Gigs: the creator's work */}
      <section id="gigs" className="container-tight py-16 lg:py-20">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>The work</Eyebrow>
              <h2 className="mt-4 text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
                Gigs by {creator.name}
              </h2>
            </div>
            <span className="text-sm text-muted-foreground">
              {creator.gigCards.length} active{' '}
              {creator.gigCards.length === 1 ? 'gig' : 'gigs'}
            </span>
          </div>
        </Reveal>

        {creator.gigCards.length === 0 ? (
          <div className="mt-10 border-y border-border/70 py-16 text-center">
            <p className="text-muted-foreground">No active gigs right now.</p>
          </div>
        ) : (
          <Stagger
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
            gap={0.06}
          >
            {creator.gigCards.map((g) => (
              <StaggerItem key={g.id}>
                <GigCard gig={g} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>

      {/* Reviews: hairline-separated editorial rows, not boxed cards */}
      {creator.reviewsReceived.length > 0 && (
        <section className="border-t border-border/70">
          <div className="container-tight py-16 lg:py-20">
            <Reveal>
              <Eyebrow>What clients say</Eyebrow>
              <h2 className="mt-4 text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
                Recent reviews
              </h2>
            </Reveal>
            <Stagger className="mt-10 divide-y divide-border/70 border-y border-border/70">
              {creator.reviewsReceived.map((r) => (
                <StaggerItem key={r.id}>
                  <figure className="grid gap-5 py-8 sm:grid-cols-[200px_1fr] sm:gap-10">
                    <div className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-4">
                      <Avatar className="size-10 border border-border">
                        {r.author.avatarUrl && (
                          <AvatarImage src={r.author.avatarUrl} alt={r.author.name} />
                        )}
                        <AvatarFallback className="text-xs">
                          {initials(r.author.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{r.author.name}</p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-sm text-warning">
                          <Star className="size-3.5 fill-warning text-warning" />
                          {r.rating}.0
                        </p>
                      </div>
                    </div>
                    <div>
                      <Quote className="size-5 text-primary/70" aria-hidden />
                      <blockquote className="mt-3 text-pretty text-lg leading-relaxed text-foreground/90">
                        {r.comment}
                      </blockquote>
                      <figcaption className="mt-3 text-sm text-muted-foreground">
                        on {r.gig.title}, {formatDistanceToNow(r.createdAt, { addSuffix: true })}
                      </figcaption>
                    </div>
                  </figure>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>
      )}
    </>
  );
}

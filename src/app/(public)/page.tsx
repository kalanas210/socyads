import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck, BadgeCheck, Lock, ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { db } from '@/lib/db';
import { GigStatus } from '@prisma/client';
import { gigCardSelect, toGigCardData } from '@/lib/queries/gig-card';
import { listCreators } from '@/lib/services/gig-service';
import { GigCard } from '@/components/gig/gig-card';
import { CreatorCard } from '@/components/creator/creator-card';
import { Button } from '@/components/ui/button';
import { SearchBar } from '@/components/layout/search-bar';
import { Eyebrow, SectionHeading } from '@/components/marketing/section';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';
import { ShaderBackdrop } from '@/components/visual/shader-backdrop';
import { HeroGallery } from '@/components/marketing/hero-gallery';
import { CATEGORIES } from '@/lib/validation/common';
import { strArray } from '@/lib/json';

export const dynamic = 'force-dynamic';

const FALLBACK_IMAGES = Array.from({ length: 8 }, (_, i) => `/img/covers/cover-${i + 1}.svg`);

async function getFeatured() {
  try {
    const gigs = await db.gig.findMany({
      where: { status: GigStatus.ACTIVE },
      orderBy: [{ orderCount: 'desc' }, { rating: 'desc' }],
      take: 8,
      select: gigCardSelect,
    });
    return gigs.map((g) => toGigCardData(g));
  } catch {
    return [];
  }
}

async function getCreators() {
  try {
    const profiles = await listCreators();
    return profiles.slice(0, 6).map((p) => ({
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
  } catch {
    return [];
  }
}

const TIERS = [
  {
    label: 'API verified',
    tone: 'text-success',
    icon: BadgeCheck,
    desc: 'Subscriber and view counts pulled live from the platform API, YouTube via Google. The strongest signal we offer.',
  },
  {
    label: 'Live verified',
    tone: 'text-primary',
    icon: ShieldCheck,
    desc: 'Numbers confirmed on a recorded screen-share and cross-checked against the public profile before a badge is granted.',
  },
  {
    label: 'Self reported',
    tone: 'text-muted-foreground',
    icon: Sparkles,
    desc: 'Creator-provided via screenshots and not yet independently confirmed. Always labeled plainly, never dressed up.',
  },
];

const STATS = [
  { v: '12K+', l: 'Verified creators' },
  { v: '4.9/5', l: 'Average creator rating' },
  { v: '100%', l: 'Escrow-protected orders' },
];

const PLATFORMS = ['YouTube', 'Instagram', 'TikTok', 'Facebook', 'Twitch', 'X', 'Snapchat'];

export default async function HomePage() {
  const [featured, creators] = await Promise.all([getFeatured(), getCreators()]);
  const galleryImages = (featured.map((g) => g.image).filter(Boolean) as string[]).length
    ? (featured.map((g) => g.image).filter(Boolean) as string[])
    : FALLBACK_IMAGES;
  const whyImage = featured.find((g) => g.image)?.image ?? FALLBACK_IMAGES[2];

  return (
    <>
      {/* ---------------------------------------------------------------- HERO */}
      <section className="relative overflow-hidden">
        <div className="editorial-mesh absolute inset-0" aria-hidden />
        <div className="mask-fade-b absolute inset-0 opacity-[0.5]" aria-hidden>
          <ShaderBackdrop className="size-full" intensity={0.6} />
        </div>
        <div
          className="absolute inset-0 bg-gradient-to-r from-background via-background/50 to-transparent"
          aria-hidden
        />

        <div className="container-tight relative z-10 grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <Reveal>
              <Eyebrow>Influencer marketing, without the guesswork</Eyebrow>
            </Reveal>
            <Reveal delay={0.06}>
              <h1 className="mt-6 max-w-2xl text-balance font-display text-[3rem] font-extrabold leading-[0.95] tracking-[-0.03em] sm:text-7xl lg:text-[5.25rem]">
                Hire creators whose audience is{' '}
                <span className="text-primary">actually verified</span>.
              </h1>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-7 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
                socyads connects brands with social media creators for sponsored content, ads and
                reviews. Verified audience numbers, escrow-protected payments, and the entire
                campaign in one place.
              </p>
            </Reveal>

            <Reveal delay={0.18}>
              <div className="mt-9 max-w-lg">
                <SearchBar placeholder="Try cricket YouTuber under $500" />
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button size="lg" variant="default" asChild>
                  <Link href="/explore">
                    Explore creators <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/register?role=SELLER">Become a creator</Link>
                </Button>
              </div>
            </Reveal>

            <Reveal delay={0.24}>
              <dl className="mt-14 grid max-w-lg grid-cols-3 divide-x divide-border/70 border-y border-border/70">
                {[
                  { v: '100%', l: 'Verified audiences' },
                  { v: 'Escrow', l: 'Protected payments' },
                  { v: '4 step', l: 'Brief to delivery' },
                ].map((s) => (
                  <div key={s.l} className="px-4 py-5 first:pl-0">
                    <dt className="font-display text-2xl font-bold tracking-tight">{s.v}</dt>
                    <dd className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                      {s.l}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          {/* Right: animated image gallery with floating proof chips */}
          <Reveal className="relative hidden lg:block" delay={0.1}>
            <HeroGallery images={galleryImages} />
            {/* floating verified chip */}
            <div className="animate-float absolute -left-4 top-10 z-20 rounded-xl border border-border bg-card/90 p-4 shadow-lift backdrop-blur">
              <div className="flex items-center gap-2">
                <BadgeCheck className="size-4 text-success" />
                <p className="text-sm font-semibold">428K verified subscribers</p>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">API confirmed via YouTube</p>
            </div>
            {/* floating escrow chip */}
            <div
              className="animate-float absolute -right-3 bottom-10 z-20 rounded-xl border border-border bg-card/90 p-4 shadow-lift backdrop-blur"
              style={{ animationDelay: '1.4s' }}
            >
              <div className="flex items-center gap-2">
                <Lock className="size-4 text-primary" />
                <p className="text-sm font-semibold">$450 in escrow</p>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">Released on approval</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* --------------------------------------------------- PLATFORM MARQUEE */}
      <section className="border-y border-border/70 bg-card/30">
        <div className="container-tight flex items-center gap-6 py-6">
          <span className="shrink-0 text-xs uppercase tracking-[0.18em] text-muted-foreground">
            Verified across
          </span>
          <div className="pause-on-hover mask-edges-x relative overflow-hidden">
            <div className="animate-marquee flex w-max items-center gap-10">
              {[...PLATFORMS, ...PLATFORMS].map((p, i) => (
                <span key={`${p}-${i}`} className="font-display text-lg font-semibold text-foreground/70">
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- FEATURED */}
      <section className="container-tight py-24">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              eyebrow="Featured work"
              title="Campaigns from top creators"
              lead="A snapshot of the highest-performing gigs on the platform right now."
            />
            <Link
              href="/explore"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
            >
              Explore all
              <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </Reveal>
        {featured.length > 0 ? (
          <Stagger className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" gap={0.06}>
            {featured.map((gig) => (
              <StaggerItem key={gig.id}>
                <GigCard gig={gig} />
              </StaggerItem>
            ))}
          </Stagger>
        ) : (
          <Reveal>
            <div className="mt-12 flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
              <p className="max-w-md text-balance font-display text-2xl font-bold leading-snug sm:text-3xl">
                Featured campaigns appear here as creators publish.
              </p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Be the first verified creator in your niche, or explore the marketplace as it fills
                up.
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-3">
                <Button variant="default" asChild>
                  <Link href="/explore">
                    Browse the marketplace <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/register?role=SELLER">Become a creator</Link>
                </Button>
              </div>
            </div>
          </Reveal>
        )}
      </section>

      {/* --------------------------------------------------------- CREATORS */}
      {creators.length > 0 && (
        <section className="border-y border-border/70 bg-card/30">
          <div className="container-tight py-24">
            <Reveal>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <SectionHeading
                  eyebrow="The creators"
                  title="Meet verified profiles"
                  lead="Real people with audiences we have independently confirmed, ready to work with your brand."
                />
                <Link
                  href="/creators"
                  className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
                >
                  Browse all creators
                  <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </Reveal>
            <Stagger
              className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
              gap={0.06}
            >
              {creators.map((c) => (
                <StaggerItem key={c.userId}>
                  <CreatorCard creator={c} />
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>
      )}

      {/* ------------------------------------------- WHY (image + statement) */}
      <section className="container-tight py-24" id="why">
        <div className="grid items-center gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
          <Reveal>
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-border bg-secondary shadow-[0_40px_80px_-44px_rgba(40,20,10,0.5)]">
              <Image
                src={whyImage}
                alt="A verified socyads creator at work"
                fill
                sizes="(max-width: 1024px) 90vw, 460px"
                className="object-cover"
              />
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/85 px-3 py-1.5 text-xs font-medium backdrop-blur">
                <BadgeCheck className="size-3.5 text-success" />
                Audience independently verified
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <Eyebrow>Why socyads</Eyebrow>
            <p className="mt-6 max-w-2xl text-balance font-display text-3xl font-bold leading-[1.12] tracking-[-0.02em] sm:text-4xl lg:text-[2.9rem]">
              We turn influencer marketing into something you can{' '}
              <span className="text-primary">measure and trust</span>, by verifying every audience,
              protecting every payment, and keeping the whole campaign in one place.
            </p>
            <dl className="mt-12 grid gap-8 sm:grid-cols-3">
              {STATS.map((s) => (
                <div key={s.l}>
                  <dt className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
                    {s.v}
                  </dt>
                  <dd className="mt-2 text-sm leading-snug text-muted-foreground">{s.l}</dd>
                </div>
              ))}
            </dl>
            <Button className="mt-10" variant="outline" asChild>
              <Link href="/how-it-works">
                How it works <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------------------------------------- TRUST */}
      <section className="border-t border-border/70">
        <div className="container-tight py-24" id="trust">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <Reveal>
              <Eyebrow>Trust is the product</Eyebrow>
              <h2 className="mt-5 max-w-md text-balance font-display text-4xl font-bold leading-[1.05] tracking-[-0.02em] sm:text-5xl">
                Three levels of verification, always shown
              </h2>
              <p className="mt-5 max-w-md text-pretty leading-relaxed text-muted-foreground">
                Fake follower counts are the biggest risk in influencer marketing. We grade every
                creator&apos;s audience and show buyers exactly how each number was confirmed.
              </p>
              <Button className="mt-7" variant="outline" asChild>
                <Link href="/how-it-works#trust">
                  Learn about verification <ArrowRight className="size-4" />
                </Link>
              </Button>
            </Reveal>
            <Stagger className="divide-y divide-border/70 border-y border-border/70">
              {TIERS.map((t) => (
                <StaggerItem key={t.label}>
                  <div className="flex items-start gap-5 py-7">
                    <t.icon className={`mt-0.5 size-6 shrink-0 ${t.tone}`} />
                    <div>
                      <p className="font-display text-lg font-bold tracking-tight">{t.label}</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.desc}</p>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- CATEGORIES */}
      <section className="border-t border-border/70">
        <div className="container-tight py-16">
          <Reveal>
            <Eyebrow>Browse by category</Eyebrow>
          </Reveal>
          <div className="mt-7 flex flex-wrap gap-2.5">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat}
                href={`/explore?category=${encodeURIComponent(cat)}`}
                className="rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground/85 transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------- EDITORIAL STATEMENT */}
      <section className="container-tight py-24">
        <Reveal>
          <p className="max-w-5xl text-balance font-display text-3xl font-bold leading-[1.15] tracking-[-0.02em] sm:text-4xl lg:text-5xl">
            We built socyads on a single belief, that{' '}
            <span className="text-primary">a verified audience</span> is worth more than a big one.
            Every badge, every escrow release and every masked contact exists to keep that promise.
          </p>
        </Reveal>
      </section>
    </>
  );
}

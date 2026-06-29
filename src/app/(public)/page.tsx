import Link from 'next/link';
import Image from 'next/image';
import {
  ShieldCheck,
  BadgeCheck,
  Lock,
  MessagesSquare,
  ArrowRight,
  ArrowUpRight,
  Quote,
} from 'lucide-react';
import { db } from '@/lib/db';
import { GigStatus } from '@prisma/client';
import { gigCardSelect, toGigCardData } from '@/lib/queries/gig-card';
import { GigCard } from '@/components/gig/gig-card';
import { Button } from '@/components/ui/button';
import { SearchBar } from '@/components/layout/search-bar';
import { Eyebrow, SectionHeading } from '@/components/marketing/section';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';
import { CATEGORIES } from '@/lib/validation/common';

export const dynamic = 'force-dynamic';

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

const STEPS = [
  {
    n: '01',
    title: 'Discover verified creators',
    desc: 'Browse by niche or describe your campaign and let AI matching surface creators whose audience is genuinely confirmed.',
  },
  {
    n: '02',
    title: 'Order and fund escrow',
    desc: 'Pick a package and pay into escrow. Your money is held safely and only released when you approve the delivered work.',
  },
  {
    n: '03',
    title: 'Collaborate in one place',
    desc: 'Brief, message, schedule calls, and receive every deliverable on CreatorHub, with contact masking that keeps deals protected.',
  },
];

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
    icon: Quote,
    desc: 'Creator-provided via screenshots and not yet independently confirmed. Always labeled plainly, never dressed up.',
  },
];

export default async function HomePage() {
  const featured = await getFeatured();

  return (
    <>
      {/* Hero: asymmetric, left-weighted, editorial */}
      <section className="gradient-mesh relative overflow-hidden">
        <div className="container-tight grid items-center gap-12 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div>
            <Eyebrow>Influencer marketing, without the guesswork</Eyebrow>
            <h1 className="mt-6 text-balance font-display text-[2.6rem] font-medium leading-[1.02] tracking-tight sm:text-6xl lg:text-[4.25rem]">
              Hire creators whose audience is{' '}
              <span className="italic text-primary">actually verified</span>.
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              CreatorHub connects brands with social media creators for sponsored content, ads, and
              reviews. Verified audience numbers, escrow-protected payments, and the entire campaign
              in one place.
            </p>

            <div className="mt-8 max-w-lg">
              <SearchBar placeholder="Try cricket YouTuber under $500" />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button size="lg" variant="brand" asChild>
                <Link href="/explore">
                  Explore creators <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/register?role=SELLER">Become a creator</Link>
              </Button>
            </div>

            <dl className="mt-12 grid max-w-lg grid-cols-3 divide-x divide-border/70 border-y border-border/70">
              {[
                { v: '100%', l: 'Verified audiences' },
                { v: 'Escrow', l: 'Protected payments' },
                { v: '4 step', l: 'Brief to delivery' },
              ].map((s) => (
                <div key={s.l} className="px-4 py-5 first:pl-0">
                  <dt className="font-display text-2xl font-medium tracking-tight">{s.v}</dt>
                  <dd className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    {s.l}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Hero visual: one tall image, one solid stat tile. No glass, no blobs. */}
          <Reveal className="relative hidden lg:block" delay={0.1}>
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-border">
              <Image
                src="https://picsum.photos/seed/creatorhub-hero-portrait/1000/1250"
                alt="A verified creator at work"
                fill
                sizes="480px"
                className="object-cover"
                priority
              />
              <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-background/90 to-transparent" />
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-md border border-border/70 bg-background/80 px-3 py-1.5 text-xs backdrop-blur">
                <BadgeCheck className="size-3.5 text-success" />
                <span className="font-medium">API verified</span>
                <span className="text-muted-foreground">428K subscribers</span>
              </div>
            </div>
            <div className="absolute -left-6 top-10 rounded-lg border border-border bg-card p-4 shadow-lift">
              <div className="flex items-center gap-2">
                <Lock className="size-4 text-primary" />
                <p className="text-sm font-medium">$450 in escrow</p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Released on approval</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Quiet platform strip */}
      <section className="border-y border-border/70">
        <div className="container-tight flex flex-wrap items-center gap-x-8 gap-y-3 py-5 text-sm text-muted-foreground">
          <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground/70">
            Verified across
          </span>
          {['YouTube', 'Instagram', 'TikTok', 'Facebook'].map((p) => (
            <span key={p} className="font-display text-base text-foreground/80">
              {p}
            </span>
          ))}
        </div>
      </section>

      {/* Featured gigs */}
      {featured.length > 0 && (
        <section className="container-tight py-20">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading
                eyebrow="Featured work"
                title="Campaigns from top creators"
                lead="A snapshot of the highest-performing gigs on the platform right now."
              />
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                Explore all <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </Reveal>
          <Stagger className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" gap={0.06}>
            {featured.map((gig) => (
              <StaggerItem key={gig.id}>
                <GigCard gig={gig} />
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      {/* Process: fynest-style sequential reveal, numbered, hairline rail */}
      <section className="border-y border-border/70 bg-card/30" id="how">
        <div className="container-tight py-20">
          <Reveal>
            <SectionHeading
              eyebrow="How it works"
              title="A streamlined process, protected end to end"
              lead="From the first brief to the final deliverable, every step is built to keep both brands and creators safe."
            />
          </Reveal>
          <Stagger className="mt-14 grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
            {STEPS.map((s) => (
              <StaggerItem key={s.n} className="bg-background p-8">
                <span className="font-display text-5xl font-medium text-primary/90">{s.n}</span>
                <h3 className="mt-6 font-display text-xl font-medium tracking-tight">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Trust tiers: full-width editorial rows, not an icon-card grid */}
      <section className="container-tight py-20" id="trust">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <Eyebrow>Trust is the product</Eyebrow>
            <h2 className="mt-5 text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
              Three levels of verification, always shown
            </h2>
            <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted-foreground">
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
                <div className="flex items-start gap-5 py-6">
                  <t.icon className={`mt-0.5 size-6 shrink-0 ${t.tone}`} />
                  <div>
                    <p className="font-display text-lg font-medium tracking-tight">{t.label}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t.desc}</p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Category index: a quiet, typographic row */}
      <section className="border-t border-border/70">
        <div className="container-tight py-16">
          <Reveal>
            <Eyebrow>Browse by category</Eyebrow>
          </Reveal>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat}
                href={`/explore?category=${encodeURIComponent(cat)}`}
                className="rounded-md border border-border px-4 py-2 text-sm text-foreground/85 transition-colors hover:border-foreground/30 hover:text-primary"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA: textured panel, no gradient pill */}
      <section className="container-tight pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card px-6 py-16 text-center sm:px-16 sm:py-20">
            <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
                Run campaigns you can actually trust
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-pretty leading-relaxed text-muted-foreground">
                Join free, get welcome points, and find your first verified creator today.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button size="lg" variant="brand" asChild>
                  <Link href="/register">Get started, it&apos;s free</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/explore">
                    Browse creators <MessagesSquare className="size-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}

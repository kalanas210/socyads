import Link from 'next/link';
import {
  ShieldCheck,
  BadgeCheck,
  Sparkles,
  Lock,
  MessagesSquare,
  Trophy,
  ArrowRight,
  Search,
  Trophy as TrophyIcon,
} from 'lucide-react';
import { db } from '@/lib/db';
import { GigStatus } from '@prisma/client';
import { gigCardSelect, toGigCardData } from '@/lib/queries/gig-card';
import { GigCard } from '@/components/gig/gig-card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SearchBar } from '@/components/layout/search-bar';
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

const TRUST_TIERS = [
  {
    icon: BadgeCheck,
    tone: 'text-success',
    label: 'API-verified',
    desc: 'Subscriber & view counts pulled live from the platform API (YouTube via Google).',
  },
  {
    icon: ShieldCheck,
    tone: 'text-warning-foreground',
    label: 'Live-verified',
    desc: 'Numbers confirmed on a recorded screen-share and cross-checked against the public profile.',
  },
  {
    icon: Sparkles,
    tone: 'text-muted-foreground',
    label: 'Self-reported',
    desc: 'Creator-provided via screenshots. We always show you exactly how each stat was verified.',
  },
];

const STEPS = [
  { icon: Search, title: 'Discover verified creators', desc: 'Browse or use AI matching to find creators whose audience is genuinely verified.' },
  { icon: Lock, title: 'Order & pay into escrow', desc: 'Your payment is held safely until you approve the delivered work.' },
  { icon: MessagesSquare, title: 'Collaborate in one place', desc: 'Brief, chat, schedule calls, and receive deliverables — all on CreatorHub.' },
];

export default async function HomePage() {
  const featured = await getFeatured();

  return (
    <>
      {/* Hero */}
      <section className="gradient-mesh relative overflow-hidden border-b">
        <div className="container-tight grid gap-10 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div className="flex flex-col justify-center">
            <Badge variant="brand" className="mb-5 w-fit gap-1.5 px-3 py-1">
              <Trophy className="size-3.5" /> Built for cricket & sports creators — open to every niche
            </Badge>
            <h1 className="text-balance font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Hire creators whose audience is <span className="text-primary">actually verified</span>.
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-lg text-muted-foreground">
              CreatorHub connects brands with social media creators for sponsored content, ads, and
              reviews — with verified audience numbers, safe escrow payments, and everything in one
              place.
            </p>
            <div className="mt-7 max-w-lg">
              <SearchBar placeholder="Try “cricket YouTuber under $500”…" />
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
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[
                { v: '100%', l: 'Verified audiences' },
                { v: 'Escrow', l: 'Protected payments' },
                { v: 'AI', l: 'Smart matching' },
              ].map((s) => (
                <div key={s.l}>
                  <dt className="font-display text-2xl font-bold">{s.v}</dt>
                  <dd className="text-xs text-muted-foreground">{s.l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative hidden lg:block">
            <div className="absolute inset-0 rounded-3xl border bg-card/60 shadow-card backdrop-blur" />
            <div className="relative space-y-4 p-6">
              <div className="rounded-2xl border bg-background p-4 shadow-soft">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 place-items-center rounded-full bg-success/12 text-success">
                    <BadgeCheck className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">YouTube · API-verified</p>
                    <p className="text-xs text-muted-foreground">428,000 subscribers · live from API</p>
                  </div>
                </div>
              </div>
              <div className="ml-8 rounded-2xl border bg-background p-4 shadow-soft">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary">
                    <Lock className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">$450 held in escrow</p>
                    <p className="text-xs text-muted-foreground">Released when you approve delivery</p>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border bg-background p-4 shadow-soft">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 place-items-center rounded-full bg-brand/10 text-brand">
                    <Sparkles className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">AI matched 6 creators</p>
                    <p className="text-xs text-muted-foreground">“cricket reels, budget $500”</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-tight py-12">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-display text-2xl font-bold">Browse by category</h2>
          <Link href="/explore" className="text-sm font-medium text-primary hover:underline">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat}
              href={`/explore?category=${encodeURIComponent(cat)}`}
              className="rounded-xl border bg-card p-4 text-center text-sm font-medium shadow-soft transition hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary hover:shadow-card"
            >
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured gigs */}
      {featured.length > 0 && (
        <section className="container-tight py-12">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold">Featured gigs</h2>
              <p className="text-sm text-muted-foreground">Top-performing creators on the platform.</p>
            </div>
            <Link href="/explore" className="text-sm font-medium text-primary hover:underline">
              Explore all
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((gig) => (
              <GigCard key={gig.id} gig={gig} />
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="border-y bg-card/40 py-16" id="how">
        <div className="container-tight">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold">How CreatorHub works</h2>
            <p className="mt-2 text-muted-foreground">From discovery to delivery, protected end to end.</p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="relative rounded-2xl border bg-background p-6 shadow-soft">
                <span className="absolute right-5 top-5 font-display text-4xl font-bold text-muted/60">
                  {i + 1}
                </span>
                <div className="mb-4 grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
                  <s.icon className="size-6" />
                </div>
                <h3 className="font-display text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="container-tight py-16" id="trust">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Badge variant="success" className="mb-4">
              <ShieldCheck /> Trust is the product
            </Badge>
            <h2 className="font-display text-3xl font-bold">Three levels of verification — always shown</h2>
            <p className="mt-3 text-muted-foreground">
              Fake follower counts are the biggest risk in influencer marketing. We grade every
              creator's audience and show buyers exactly how each number was confirmed.
            </p>
            <Button className="mt-6" variant="outline" asChild>
              <Link href="/how-it-works#trust">
                Learn about verification <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
          <div className="space-y-4">
            {TRUST_TIERS.map((t) => (
              <div key={t.label} className="flex gap-4 rounded-2xl border bg-card p-5 shadow-soft">
                <div className={`grid size-11 shrink-0 place-items-center rounded-full bg-secondary ${t.tone}`}>
                  <t.icon className="size-5" />
                </div>
                <div>
                  <p className="font-semibold">{t.label}</p>
                  <p className="text-sm text-muted-foreground">{t.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-tight pb-20">
        <div className="gradient-mesh overflow-hidden rounded-3xl border p-10 text-center shadow-card sm:p-14">
          <TrophyIcon className="mx-auto mb-4 size-10 text-primary" />
          <h2 className="font-display text-3xl font-bold sm:text-4xl">Ready to run campaigns you can trust?</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Join free, get welcome points, and find your first verified creator today.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="brand" asChild>
              <Link href="/register">Get started — it's free</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/explore">Browse creators</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

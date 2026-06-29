import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, Coins, Sparkles, Rocket, Gift, ArrowRight, ArrowUpRight } from 'lucide-react';
import { env } from '@/lib/env';
import { Button } from '@/components/ui/button';
import { Eyebrow, SectionHeading } from '@/components/marketing/section';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';

export const metadata: Metadata = { title: 'Pricing' };

export default function PricingPage() {
  const commissionPct = (env.PLATFORM_COMMISSION_BPS / 100).toFixed(0);
  const pointsPerUsd = env.POINTS_PER_USD;
  const bundles = [500, 1000, 5000, 10000];

  const brandFeatures = [
    'Pay only the gig price you see, no buyer fees',
    'Escrow protection on every order',
    'Free AI matching for members',
    `${env.SIGNUP_BONUS_POINTS} welcome points on signup`,
    'In-platform chat, briefs, and video calls',
  ];

  const creatorFeatures = [
    `You keep ${100 - Number(commissionPct)}% of completed orders`,
    'Verified badges that win more orders',
    'Set your own tiered packages and prices',
    'Escrow guarantees you get paid on approval',
    'Boost gigs into promoted slots, optional',
  ];

  const pointUses = [
    {
      icon: Sparkles,
      tone: 'text-primary',
      title: 'AI power tools',
      desc: `${env.AI_FREE_MONTHLY_QUOTA} free uses each month, then ${env.AI_POWER_FEATURE_POINT_COST} points each after that.`,
    },
    {
      icon: Rocket,
      tone: 'text-primary',
      title: 'Gig boosts',
      desc: `${env.BOOST_POINT_COST_PER_DAY} points per day for a clearly labeled promoted slot.`,
    },
    {
      icon: Gift,
      tone: 'text-success',
      title: 'Referrals',
      desc: `Earn ${env.REFERRAL_REWARD_POINTS} points when a referral completes their first order.`,
    },
  ];

  return (
    <>
      {/* Hero: asymmetric, left-weighted, editorial */}
      <section className="gradient-mesh relative overflow-hidden">
        <div className="container-tight grid items-end gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div>
            <Eyebrow>Simple, transparent pricing</Eyebrow>
            <h1 className="mt-6 text-balance font-display text-[2.6rem] font-medium leading-[1.02] tracking-tight sm:text-6xl lg:text-[4rem]">
              Free to join. Pay only when you{' '}
              <span className="italic text-primary">transact</span>.
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              No subscriptions and no hidden tiers. Brands pay the gig price they see, creators keep
              the majority of every order, and points quietly power the optional extras.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" variant="brand" asChild>
                <Link href="/register">
                  Get started, it&apos;s free <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/how-it-works">How it works</Link>
              </Button>
            </div>
          </div>

          <Reveal className="lg:pb-2" delay={0.1}>
            <dl className="grid grid-cols-3 divide-x divide-border/70 border-y border-border/70">
              {[
                { v: '$0', l: 'Buyer platform fee' },
                { v: `${commissionPct}%`, l: 'Creator commission' },
                { v: `${pointsPerUsd}`, l: 'Points per $1' },
              ].map((s) => (
                <div key={s.l} className="px-4 py-5 first:pl-0">
                  <dt className="font-display text-2xl font-medium tracking-tight">{s.v}</dt>
                  <dd className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">
                    {s.l}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* Two-sided: hairline-bordered columns, not glass cards */}
      <section className="border-y border-border/70">
        <div className="container-tight py-20">
          <Reveal>
            <SectionHeading
              eyebrow="Who pays what"
              title="One fair model for both sides"
              lead="Brands never pay a platform fee. Creators pay a single flat commission only on completed orders, with nothing owed until work is approved."
            />
          </Reveal>

          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border lg:grid-cols-2">
            <div className="bg-background p-8 sm:p-10">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                For brands
              </p>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-5xl font-medium tracking-tight">$0</span>
                <span className="text-sm text-muted-foreground">platform fee</span>
              </div>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Hire verified creators with zero buyer fees. You pay the gig price, nothing more.
              </p>
              <ul className="mt-7 divide-y divide-border/70 border-y border-border/70">
                {brandFeatures.map((f) => (
                  <li key={f} className="flex items-start gap-3 py-3 text-sm leading-relaxed">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button className="mt-8 w-full" variant="outline" asChild>
                <Link href="/register">Join as a brand</Link>
              </Button>
            </div>

            <div className="bg-background p-8 sm:p-10">
              <div className="flex items-center gap-2.5">
                <p className="text-xs uppercase tracking-[0.18em] text-primary">For creators</p>
                <span className="h-px w-6 bg-primary/60" aria-hidden />
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-5xl font-medium tracking-tight text-primary">
                  {commissionPct}%
                </span>
                <span className="text-sm text-muted-foreground">commission</span>
              </div>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Sell your reach and keep most of every order. Commission applies only when an order
                completes.
              </p>
              <ul className="mt-7 divide-y divide-border/70 border-y border-border/70">
                {creatorFeatures.map((f) => (
                  <li key={f} className="flex items-start gap-3 py-3 text-sm leading-relaxed">
                    <Check className="mt-0.5 size-4 shrink-0 text-success" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button className="mt-8 w-full" variant="brand" asChild>
                <Link href="/register?role=SELLER">Become a creator</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Points: explained editorially, then a bundle rail */}
      <section className="container-tight py-20" id="points">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <Eyebrow>The points system</Eyebrow>
            <h2 className="mt-5 text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
              A closed-loop currency for the extras
            </h2>
            <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted-foreground">
              Points are a spend-only currency on CreatorHub, priced at {pointsPerUsd} points per $1.
              They are never cashable and never expire into money. You top up only when you want to
              unlock something optional.
            </p>
            <Button className="mt-7" variant="outline" asChild>
              <Link href="/register">
                Claim {env.SIGNUP_BONUS_POINTS} welcome points <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Reveal>

          <Stagger className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border">
            {bundles.map((points) => (
              <StaggerItem key={points} className="bg-background p-7">
                <div className="flex items-center gap-2 text-primary">
                  <Coins className="size-4" />
                  <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    Top up
                  </span>
                </div>
                <p className="mt-5 font-display text-3xl font-medium tracking-tight">
                  {points.toLocaleString()}
                </p>
                <p className="text-sm text-muted-foreground">points</p>
                <p className="mt-4 text-sm font-medium text-foreground/85">
                  ${(points / pointsPerUsd).toFixed(0)}
                </p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>

        {/* What points unlock: hairline rows, not an icon-card grid */}
        <Stagger className="mt-14 divide-y divide-border/70 border-y border-border/70">
          {pointUses.map((u) => (
            <StaggerItem key={u.title}>
              <div className="flex items-start gap-5 py-6">
                <u.icon className={`mt-0.5 size-6 shrink-0 ${u.tone}`} />
                <div className="grid gap-1 sm:grid-cols-[200px_1fr] sm:gap-6">
                  <p className="font-display text-lg font-medium tracking-tight">{u.title}</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">{u.desc}</p>
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* Closing CTA: textured panel, no gradient pill */}
      <section className="container-tight pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card px-6 py-16 text-center sm:px-16 sm:py-20">
            <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
                Start free in under a minute
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-pretty leading-relaxed text-muted-foreground">
                Join free, collect your welcome points, and only ever pay when you transact.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button size="lg" variant="brand" asChild>
                  <Link href="/register">
                    Get started <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/explore">
                    Browse creators <ArrowUpRight className="size-4" />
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

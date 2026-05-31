import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, ShoppingBag, Megaphone, Coins, Sparkles, Rocket, Gift, ArrowRight } from 'lucide-react';
import { env } from '@/lib/env';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'Pricing' };

export default function PricingPage() {
  const commissionPct = (env.PLATFORM_COMMISSION_BPS / 100).toFixed(0);
  const pointsPerUsd = env.POINTS_PER_USD;
  const bundles = [500, 1000, 5000, 10000];

  return (
    <>
      <section className="gradient-mesh border-b">
        <div className="container-tight py-16 text-center lg:py-20">
          <Badge variant="brand" className="mb-4"><Coins className="size-3.5" /> Simple, transparent pricing</Badge>
          <h1 className="mx-auto max-w-2xl text-balance font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            Free to join. Pay only when you transact.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            No subscriptions. Buyers pay per gig; creators keep the majority of every order. Points
            power optional extras.
          </p>
        </div>
      </section>

      {/* Two-sided */}
      <section className="container-tight py-16">
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="p-7">
            <div className="mb-4 grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
              <ShoppingBag className="size-6" />
            </div>
            <h2 className="font-display text-xl font-bold">For brands</h2>
            <p className="mt-1 text-sm text-muted-foreground">Hire verified creators with zero buyer fees.</p>
            <p className="mt-5 font-display text-4xl font-extrabold">$0<span className="text-base font-medium text-muted-foreground"> /platform fee</span></p>
            <ul className="mt-5 space-y-2.5 text-sm">
              {['Pay only the gig price you see', 'Escrow protection on every order', 'Free AI matching for members', `${env.SIGNUP_BONUS_POINTS} welcome points on signup`, 'In-platform chat, briefs & video calls'].map((f) => (
                <li key={f} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{f}</li>
              ))}
            </ul>
            <Button className="mt-6 w-full" asChild><Link href="/register">Join as a brand</Link></Button>
          </Card>

          <Card className="border-primary/30 p-7 shadow-card">
            <div className="mb-4 grid size-12 place-items-center rounded-xl bg-brand/10 text-brand">
              <Megaphone className="size-6" />
            </div>
            <h2 className="font-display text-xl font-bold">For creators</h2>
            <p className="mt-1 text-sm text-muted-foreground">Sell your reach; keep most of every order.</p>
            <p className="mt-5 font-display text-4xl font-extrabold">{commissionPct}%<span className="text-base font-medium text-muted-foreground"> commission</span></p>
            <ul className="mt-5 space-y-2.5 text-sm">
              {[`You keep ${100 - Number(commissionPct)}% of completed orders`, 'Verified badges that win more orders', 'Set your own tiered packages & prices', 'Escrow guarantees you get paid on approval', 'Boost gigs into promoted slots (optional)'].map((f) => (
                <li key={f} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{f}</li>
              ))}
            </ul>
            <Button className="mt-6 w-full" variant="brand" asChild><Link href="/register?role=SELLER">Become a creator</Link></Button>
          </Card>
        </div>
      </section>

      {/* Points */}
      <section className="border-y bg-card/40 py-16">
        <div className="container-tight">
          <div className="mb-8 text-center">
            <h2 className="font-display text-2xl font-bold">Points</h2>
            <p className="text-muted-foreground">
              A closed-loop, spend-only currency — {pointsPerUsd} points per $1. Never cashable.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {bundles.map((points) => (
              <Card key={points} className="p-6 text-center">
                <Coins className="mx-auto mb-2 size-6 text-warning-foreground" />
                <p className="font-display text-2xl font-bold">{points.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">points</p>
                <p className="mt-2 font-semibold">${(points / pointsPerUsd).toFixed(0)}</p>
              </Card>
            ))}
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Card className="flex items-start gap-3 p-5">
              <Sparkles className="size-5 shrink-0 text-brand" />
              <div>
                <p className="font-medium">AI power tools</p>
                <p className="text-sm text-muted-foreground">{env.AI_FREE_MONTHLY_QUOTA} free uses/month, then {env.AI_POWER_FEATURE_POINT_COST} pts each.</p>
              </div>
            </Card>
            <Card className="flex items-start gap-3 p-5">
              <Rocket className="size-5 shrink-0 text-primary" />
              <div>
                <p className="font-medium">Gig boosts</p>
                <p className="text-sm text-muted-foreground">{env.BOOST_POINT_COST_PER_DAY} pts/day for a labeled promoted slot.</p>
              </div>
            </Card>
            <Card className="flex items-start gap-3 p-5">
              <Gift className="size-5 shrink-0 text-success" />
              <div>
                <p className="font-medium">Referrals</p>
                <p className="text-sm text-muted-foreground">Earn {env.REFERRAL_REWARD_POINTS} pts when a referral completes their first order.</p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-tight py-16">
        <div className="gradient-mesh overflow-hidden rounded-3xl border p-10 text-center shadow-card">
          <h2 className="font-display text-3xl font-bold">Start free in under a minute</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="brand" asChild><Link href="/register">Get started <ArrowRight className="size-4" /></Link></Button>
            <Button size="lg" variant="outline" asChild><Link href="/how-it-works">How it works</Link></Button>
          </div>
        </div>
      </section>
    </>
  );
}

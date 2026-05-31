import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Search,
  Lock,
  MessagesSquare,
  BadgeCheck,
  ShieldCheck,
  Sparkles,
  Megaphone,
  CreditCard,
  Star,
  ArrowRight,
  LifeBuoy,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = { title: 'How it works' };

const BUYER_STEPS = [
  { icon: Search, title: 'Discover verified creators', desc: 'Browse or use AI matching to find creators whose audience is genuinely verified.' },
  { icon: Lock, title: 'Order & pay into escrow', desc: 'Pick a package and pay. Your money is held safely — released only when you approve.' },
  { icon: MessagesSquare, title: 'Collaborate in one place', desc: 'Brief, chat, schedule calls, and receive deliverables — all on CreatorHub.' },
  { icon: Star, title: 'Approve & review', desc: 'Accept the work to release payment, then leave a review to build the community.' },
];

const SELLER_STEPS = [
  { icon: BadgeCheck, title: 'Apply & get verified', desc: 'Connect your channels — YouTube via Google for instant API-verification, others via cross-check + a quick screen-share.' },
  { icon: Megaphone, title: 'Publish gigs', desc: 'Create tiered packages with our 6-step wizard. An admin reviews, then you go live.' },
  { icon: CreditCard, title: 'Deliver & get paid', desc: 'Fulfil orders; escrow releases your earnings on approval, minus a transparent platform fee.' },
];

const TIERS = [
  { icon: BadgeCheck, tone: 'text-success', label: 'API-verified', desc: 'Subscriber & view counts pulled live from the platform API (YouTube via Google OAuth). The strongest signal — green badge.' },
  { icon: ShieldCheck, tone: 'text-warning-foreground', label: 'Live-verified', desc: 'Numbers confirmed on a recorded screen-share and cross-checked against the public profile — amber badge.' },
  { icon: Sparkles, tone: 'text-muted-foreground', label: 'Self-reported', desc: 'Creator-provided via screenshots, not yet independently confirmed — grey badge. Always labeled honestly.' },
];

const FAQ = [
  { q: 'How does escrow protect me?', a: 'Buyers pay upfront into escrow. Funds are only released to the creator when the buyer approves the delivery. If something goes wrong, either side can open a dispute and an admin resolves it.' },
  { q: 'What is the platform fee?', a: 'CreatorHub takes a transparent commission on completed orders (15% from the seller). Buyers pay only the listed gig price. See the Pricing page for details.' },
  { q: 'Why are verified audience numbers a big deal?', a: 'Fake follower counts are the biggest risk in influencer marketing. We grade every creator’s audience and show buyers exactly how each number was confirmed, so you can spend with confidence.' },
  { q: 'Can I keep everything off-platform?', a: 'Messaging auto-hides contact details to keep deals — and escrow protection — on CreatorHub. It’s safer for both sides.' },
  { q: 'What are points for?', a: 'Points are a closed-loop, spend-only currency. Buy them or earn them via referrals, then spend on AI power tools and gig boosts. They’re never cashable.' },
];

export default function HowItWorksPage() {
  return (
    <>
      <section className="gradient-mesh border-b">
        <div className="container-tight py-16 text-center lg:py-20">
          <Badge variant="brand" className="mb-4">How CreatorHub works</Badge>
          <h1 className="mx-auto max-w-2xl text-balance font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            Trust, built into every step
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            From discovery to delivery, CreatorHub protects both brands and creators — with verified
            audiences and escrow at the core.
          </p>
        </div>
      </section>

      {/* For buyers */}
      <section className="container-tight py-16">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl font-bold">For brands</h2>
          <p className="text-muted-foreground">Run campaigns you can trust.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {BUYER_STEPS.map((s, i) => (
            <Card key={s.title} className="relative p-6">
              <span className="absolute right-5 top-4 font-display text-3xl font-bold text-muted/50">{i + 1}</span>
              <div className="mb-4 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <s.icon className="size-5" />
              </div>
              <h3 className="font-display text-base font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{s.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* For sellers */}
      <section className="border-y bg-card/40 py-16">
        <div className="container-tight">
          <div className="mb-8 text-center">
            <h2 className="font-display text-2xl font-bold">For creators</h2>
            <p className="text-muted-foreground">A professional channel for sponsorships.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {SELLER_STEPS.map((s) => (
              <Card key={s.title} className="bg-background p-6">
                <div className="mb-4 grid size-11 place-items-center rounded-xl bg-brand/10 text-brand">
                  <s.icon className="size-5" />
                </div>
                <h3 className="font-display text-base font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{s.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section id="trust" className="container-tight scroll-mt-20 py-16">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <Badge variant="success" className="mb-3"><ShieldCheck /> Trust & verification</Badge>
          <h2 className="font-display text-2xl font-bold">Three levels of verification — always shown</h2>
          <p className="mt-2 text-muted-foreground">
            We grade every creator’s audience and display exactly how each number was confirmed.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {TIERS.map((t) => (
            <Card key={t.label} className="p-6">
              <div className={`mb-3 grid size-11 place-items-center rounded-full bg-secondary ${t.tone}`}>
                <t.icon className="size-5" />
              </div>
              <p className="font-display font-semibold">{t.label}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{t.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Support / FAQ */}
      <section id="support" className="scroll-mt-20 border-t bg-card/40 py-16">
        <div className="container-tight max-w-3xl">
          <div className="mb-8 text-center">
            <Badge className="mb-3"><LifeBuoy /> Support & FAQ</Badge>
            <h2 className="font-display text-2xl font-bold">Frequently asked questions</h2>
          </div>
          <div className="space-y-3">
            {FAQ.map((f) => (
              <Card key={f.q} className="p-5">
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.a}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-tight py-16">
        <div className="gradient-mesh overflow-hidden rounded-3xl border p-10 text-center shadow-card">
          <h2 className="font-display text-3xl font-bold">Ready to get started?</h2>
          <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
            Join free, get welcome points, and find your first verified creator today.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="brand" asChild>
              <Link href="/register">Create a free account <ArrowRight className="size-4" /></Link>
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

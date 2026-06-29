import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Search,
  Lock,
  MessagesSquare,
  BadgeCheck,
  ShieldCheck,
  Quote,
  Megaphone,
  CreditCard,
  Star,
  ArrowRight,
  LifeBuoy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Eyebrow, SectionHeading } from '@/components/marketing/section';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/reveal';

export const metadata: Metadata = { title: 'How it works' };

const BUYER_STEPS = [
  {
    n: '01',
    icon: Search,
    title: 'Discover verified creators',
    desc: 'Browse by niche or use AI matching to find creators whose audience numbers are genuinely confirmed, not guessed.',
  },
  {
    n: '02',
    icon: Lock,
    title: 'Order and fund escrow',
    desc: 'Pick a package and pay into escrow. Your money is held safely and released only when you approve the delivered work.',
  },
  {
    n: '03',
    icon: MessagesSquare,
    title: 'Collaborate in one place',
    desc: 'Brief, chat, schedule calls, and receive every deliverable on CreatorHub, with contact masking that keeps deals protected.',
  },
  {
    n: '04',
    icon: Star,
    title: 'Approve and review',
    desc: 'Accept the work to release payment, then leave a review to build the community and reward strong creators.',
  },
];

const SELLER_STEPS = [
  {
    n: '01',
    icon: BadgeCheck,
    title: 'Apply and get verified',
    desc: 'Connect your channels. YouTube verifies instantly via Google, while others are cross-checked alongside a quick screen-share.',
  },
  {
    n: '02',
    icon: Megaphone,
    title: 'Publish your gigs',
    desc: 'Build tiered packages with the 6-step wizard. An admin reviews each listing, then you go live to brands.',
  },
  {
    n: '03',
    icon: CreditCard,
    title: 'Deliver and get paid',
    desc: 'Fulfil orders and escrow releases your earnings on approval, minus a transparent platform fee with no surprises.',
  },
];

const TIERS = [
  {
    icon: BadgeCheck,
    tone: 'text-success',
    label: 'API verified',
    desc: 'Subscriber and view counts pulled live from the platform API, YouTube via Google OAuth. The strongest signal we offer, shown with a green badge.',
  },
  {
    icon: ShieldCheck,
    tone: 'text-primary',
    label: 'Live verified',
    desc: 'Numbers confirmed on a recorded screen-share and cross-checked against the public profile before a badge is granted, shown with an amber badge.',
  },
  {
    icon: Quote,
    tone: 'text-muted-foreground',
    label: 'Self reported',
    desc: 'Creator-provided via screenshots and not yet independently confirmed, shown with a grey badge. Always labeled plainly, never dressed up.',
  },
];

const FAQ = [
  {
    q: 'How does escrow protect me?',
    a: 'Buyers pay upfront into escrow. Funds are only released to the creator when the buyer approves the delivery. If something goes wrong, either side can open a dispute and an admin resolves it.',
  },
  {
    q: 'What is the platform fee?',
    a: 'CreatorHub takes a transparent commission on completed orders, 15% from the seller. Buyers pay only the listed gig price. See the Pricing page for the full breakdown.',
  },
  {
    q: 'Why are verified audience numbers a big deal?',
    a: 'Fake follower counts are the biggest risk in influencer marketing. We grade every creator audience and show buyers exactly how each number was confirmed, so you can spend with confidence.',
  },
  {
    q: 'Can I keep everything off-platform?',
    a: 'Messaging auto-hides contact details to keep deals, and escrow protection, on CreatorHub. It is safer for both sides.',
  },
  {
    q: 'What are points for?',
    a: 'Points are a closed-loop, spend-only currency. Buy them or earn them via referrals, then spend on AI power tools and gig boosts. They are never cashable.',
  },
];

export default function HowItWorksPage() {
  return (
    <>
      {/* Hero: asymmetric, left-weighted, single restrained top glow */}
      <section className="gradient-mesh relative overflow-hidden border-b border-border/70">
        <div className="container-tight grid items-end gap-10 py-16 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div>
            <Eyebrow>How CreatorHub works</Eyebrow>
            <h1 className="mt-6 text-balance font-display text-[2.6rem] font-medium leading-[1.02] tracking-tight sm:text-6xl lg:text-[4rem]">
              Trust, built into{' '}
              <span className="italic text-primary">every step</span>.
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              From the first brief to the final deliverable, CreatorHub protects both brands and
              creators, with verified audiences and escrow at the core of every campaign.
            </p>
          </div>
          <Reveal className="lg:pb-2" delay={0.1}>
            <dl className="grid grid-cols-3 divide-x divide-border/70 border-y border-border/70">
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
          </Reveal>
        </div>
      </section>

      {/* For brands: numbered editorial grid on a hairline lattice */}
      <section className="container-tight py-20">
        <Reveal>
          <SectionHeading
            eyebrow="For brands"
            title="Run campaigns you can actually trust"
            lead="Four deliberate steps take you from discovery to a deliverable you have approved, with your money protected the whole way."
          />
        </Reveal>
        <Stagger
          className="mt-14 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4"
          gap={0.06}
        >
          {BUYER_STEPS.map((s) => (
            <StaggerItem key={s.n} className="flex flex-col bg-background p-8">
              <div className="flex items-center justify-between">
                <span className="font-display text-5xl font-medium text-primary/90">{s.n}</span>
                <s.icon className="size-5 text-muted-foreground" />
              </div>
              <h3 className="mt-6 font-display text-xl font-medium tracking-tight">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* For creators: numbered editorial rows, hairline separated */}
      <section className="border-y border-border/70 bg-card/30">
        <div className="container-tight py-20">
          <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <Reveal>
              <Eyebrow>For creators</Eyebrow>
              <h2 className="mt-5 text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
                A professional channel for sponsorships
              </h2>
              <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted-foreground">
                Get verified once, publish tiered packages, and let escrow handle the awkward part.
                You focus on the work, we handle the trust.
              </p>
              <Button className="mt-7" variant="outline" asChild>
                <Link href="/register?role=SELLER">
                  Become a creator <ArrowRight className="size-4" />
                </Link>
              </Button>
            </Reveal>
            <Stagger className="divide-y divide-border/70 border-y border-border/70">
              {SELLER_STEPS.map((s) => (
                <StaggerItem key={s.n}>
                  <div className="flex items-start gap-5 py-6">
                    <span className="mt-0.5 font-display text-2xl font-medium leading-none text-primary/90">
                      {s.n}
                    </span>
                    <div>
                      <div className="flex items-center gap-2.5">
                        <s.icon className="size-5 shrink-0 text-foreground/80" />
                        <p className="font-display text-lg font-medium tracking-tight">{s.title}</p>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        {s.desc}
                      </p>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </section>

      {/* Trust tiers: asymmetric split, editorial rows */}
      <section id="trust" className="container-tight scroll-mt-20 py-20">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <Eyebrow>Trust and verification</Eyebrow>
            <h2 className="mt-5 text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
              Three levels of verification, always shown
            </h2>
            <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted-foreground">
              We grade every creator audience and display exactly how each number was confirmed, so
              a badge never has to be taken on faith.
            </p>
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

      {/* Support / FAQ: hairline-separated rows, no heavy cards */}
      <section id="support" className="scroll-mt-20 border-y border-border/70 bg-card/30">
        <div className="container-tight py-20">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <Reveal>
              <Eyebrow>Support and FAQ</Eyebrow>
              <h2 className="mt-5 text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-4xl">
                The questions brands and creators ask first
              </h2>
              <p className="mt-4 max-w-sm text-pretty leading-relaxed text-muted-foreground">
                Still unsure about something? Reach out and a real person will help you sort it out.
              </p>
              <Button className="mt-7" variant="outline" asChild>
                <Link href="/support">
                  <LifeBuoy className="size-4" /> Contact support
                </Link>
              </Button>
            </Reveal>
            <Stagger className="divide-y divide-border/70 border-t border-border/70">
              {FAQ.map((f) => (
                <StaggerItem key={f.q}>
                  <div className="py-6">
                    <h3 className="font-display text-lg font-medium tracking-tight">{f.q}</h3>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                      {f.a}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </section>

      {/* Closing CTA: textured panel, no gradient pill */}
      <section className="container-tight py-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card px-6 py-16 text-center sm:px-16 sm:py-20">
            <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
                Ready to get started?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-pretty leading-relaxed text-muted-foreground">
                Join free, get welcome points, and find your first verified creator today.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button size="lg" variant="brand" asChild>
                  <Link href="/register">
                    Create a free account <ArrowRight className="size-4" />
                  </Link>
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

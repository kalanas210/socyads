import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { FooterWordmark, BackToTop } from './footer-extras';

const COLUMNS = [
  {
    title: 'Marketplace',
    links: [
      { href: '/explore', label: 'Explore gigs' },
      { href: '/creators', label: 'Find creators' },
      { href: '/ai-match', label: 'AI matching' },
      { href: '/pricing', label: 'Points & pricing' },
    ],
  },
  {
    title: 'For creators',
    links: [
      { href: '/register?role=SELLER', label: 'Become a creator' },
      { href: '/how-it-works', label: 'How it works' },
      { href: '/sell/gigs', label: 'Creator dashboard' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/how-it-works', label: 'About' },
      { href: '/how-it-works#trust', label: 'Trust & verification' },
      { href: '/how-it-works#support', label: 'Support' },
    ],
  },
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-28 overflow-hidden border-t border-border/70">
      {/* Editorial closing line */}
      <div className="container-tight grid gap-8 py-16 md:grid-cols-[1.4fr_1fr] md:items-end">
        <h2 className="max-w-xl text-balance font-editorial text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">
          Run campaigns you can <em className="text-primary not-italic">actually trust</em>.
        </h2>
        <div className="flex flex-wrap items-center gap-3 md:justify-end">
          <Button size="lg" variant="default" asChild>
            <Link href="/register">
              Get started free <ArrowUpRight className="size-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/explore">Browse creators</Link>
          </Button>
        </div>
      </div>

      {/* Columns */}
      <div className="container-tight grid gap-12 border-t border-border/60 py-14 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="max-w-xs space-y-5">
          <Logo />
          <p className="text-sm leading-relaxed text-muted-foreground">
            The trust-first marketplace for influencer marketing. Verified audiences,
            escrow-protected payments, and one place to run the whole campaign.
          </p>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
            Built for cricket and sport, open to every niche
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              {col.title}
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-foreground/80">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="group inline-flex items-center gap-1 transition-colors hover:text-primary"
                  >
                    {l.label}
                    <ArrowUpRight className="size-3 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Oversized interactive wordmark */}
      <div className="border-t border-border/60 pb-6 pt-14">
        <div className="container-wide">
          <FooterWordmark />
        </div>
      </div>

      {/* Legal */}
      <div className="border-t border-border/60">
        <div className="container-tight flex flex-col items-center justify-between gap-4 py-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {year} socyads. A demo influencer-marketing marketplace.</p>
          <div className="flex items-center gap-4">
            <p className="hidden sm:block">Escrow-protected · Verified audiences</p>
            <BackToTop />
          </div>
        </div>
      </div>
    </footer>
  );
}

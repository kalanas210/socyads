import Link from 'next/link';
import { Logo } from '@/components/brand/logo';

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
    <footer className="relative mt-24 border-t border-border/70">
      <div className="container-tight grid gap-12 py-16 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="max-w-xs space-y-5">
          <Logo />
          <p className="text-sm leading-relaxed text-muted-foreground">
            The trust-first marketplace for influencer marketing. Verified audiences, escrow-protected
            payments, and one place to run the whole campaign.
          </p>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground/70">
            Built for cricket and sport, open to every niche
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
              {col.title}
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-foreground/80">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="transition-colors hover:text-primary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Oversized editorial wordmark band */}
      <div className="overflow-hidden border-t border-border/70">
        <div className="container-tight">
          <p
            aria-hidden
            className="select-none whitespace-nowrap py-6 font-display text-[19vw] font-medium leading-none tracking-tight text-foreground/[0.045]"
          >
            creatorhub
          </p>
        </div>
      </div>

      <div className="border-t border-border/70">
        <div className="container-tight flex flex-col items-center justify-between gap-2 py-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {year} CreatorHub. A demo influencer-marketing marketplace.</p>
          <p>Escrow-protected payments · Verified audiences</p>
        </div>
      </div>
    </footer>
  );
}

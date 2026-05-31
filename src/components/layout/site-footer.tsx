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
      { href: '/register?role=SELLER', label: 'Become a seller' },
      { href: '/how-it-works', label: 'How it works' },
      { href: '/sell/gigs', label: 'Seller dashboard' },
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
  return (
    <footer className="border-t bg-card/40">
      <div className="container-tight grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            The trust-first marketplace for influencer marketing. Verified audiences, safe escrow,
            and everything in one place.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="mb-3 text-sm font-semibold">{col.title}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="transition-colors hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        <div className="container-tight flex flex-col items-center justify-between gap-2 py-5 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} CreatorHub. A demo influencer-marketing marketplace.</p>
          <p>Built with Next.js · Escrow-protected payments</p>
        </div>
      </div>
    </footer>
  );
}

'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

type NavItem = { href: string; label: string };

/** A single animated nav item. Extracted so the key lives on a plain component. */
function NavLink({
  item,
  active,
}: {
  item: NavItem;
  active: boolean;
}) {
  return (
    <Link
      href={item.href}
      className={cn(
        'group relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
      )}
    >
      <span className="relative">
        {item.label}
        <span
          className={cn(
            'absolute -bottom-1.5 left-0 h-0.5 rounded-full bg-primary transition-all duration-300',
            active ? 'w-full' : 'w-0 group-hover:w-full',
          )}
        />
      </span>
    </Link>
  );
}

/**
 * Client shell for the marketing header. Owns two bits of interactivity the
 * server header can't: a scroll-reactive frosted background, and a magnetic
 * pill that follows the hovered nav item (shared-layout animation). All the
 * server-rendered pieces (logo, search, auth menu, mobile nav) are passed in
 * as slots so auth stays on the server.
 */
export function HeaderShell({
  nav,
  logo,
  search,
  auth,
  mobile,
}: {
  nav: NavItem[];
  logo: React.ReactNode;
  search?: React.ReactNode;
  auth: React.ReactNode;
  mobile: React.ReactNode;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300',
        scrolled
          ? 'border-b border-border/70 bg-background/80 shadow-[0_1px_24px_-12px_rgba(40,20,10,0.25)] backdrop-blur-xl'
          : 'border-b border-transparent bg-background/0',
      )}
    >
      <div className="container-tight flex h-16 items-center gap-3">
        {logo}

        <nav className="ml-4 hidden items-center lg:flex">
          {nav.map((n) => (
            <NavLink key={n.href} item={n} active={pathname === n.href} />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {search ? (
            <div key="search" className="hidden w-52 xl:block">
              {search}
            </div>
          ) : null}
          <React.Fragment key="auth">{auth}</React.Fragment>
          <React.Fragment key="mobile">{mobile}</React.Fragment>
        </div>
      </div>
    </header>
  );
}

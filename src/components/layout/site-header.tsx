import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth/session';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { SearchBar } from './search-bar';
import { UserMenu } from './user-menu';
import { MobileNav } from './mobile-nav';

const NAV = [
  { href: '/explore', label: 'Explore' },
  { href: '/creators', label: 'Creators' },
  { href: '/ai-match', label: 'AI Match' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/pricing', label: 'Pricing' },
];

export async function SiteHeader({ showSearch = true }: { showSearch?: boolean }) {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/70 backdrop-blur-xl">
      <div className="container-tight flex h-16 items-center gap-3">
        <Logo />

        <nav className="ml-3 hidden items-center lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {showSearch && (
            <div className="hidden w-52 xl:block">
              <SearchBar />
            </div>
          )}
          {user ? (
            <UserMenu
              user={{
                name: user.name,
                email: user.email,
                avatarUrl: user.avatarUrl,
                role: user.role,
                pointsBalance: user.pointsBalance,
              }}
            />
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Log in</Link>
              </Button>
              <Button variant="default" size="sm" asChild>
                <Link href="/register">Join free</Link>
              </Button>
            </div>
          )}
          <MobileNav items={NAV} isAuthed={!!user} />
        </div>
      </div>
    </header>
  );
}

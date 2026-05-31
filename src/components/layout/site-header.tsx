import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth/session';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { SearchBar } from './search-bar';
import { UserMenu } from './user-menu';

const NAV = [
  { href: '/explore', label: 'Explore' },
  { href: '/creators', label: 'Creators' },
  { href: '/ai-match', label: 'AI Match' },
  { href: '/how-it-works', label: 'How it works' },
];

export async function SiteHeader({ showSearch = true }: { showSearch?: boolean }) {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg">
      <div className="container-tight flex h-16 items-center gap-3">
        <Logo />
        {showSearch && (
          <div className="ml-2 hidden w-full max-w-sm md:block">
            <SearchBar />
          </div>
        )}
        <div className="ml-auto flex items-center gap-1">
          <nav className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((n) => (
              <Button key={n.href} variant="ghost" size="sm" asChild>
                <Link href={n.href}>{n.label}</Link>
              </Button>
            ))}
          </nav>
          <div className="ml-1 flex items-center gap-2">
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
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/login">Log in</Link>
                </Button>
                <Button variant="brand" size="sm" asChild>
                  <Link href="/register">Join free</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth/session';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { SearchBar } from './search-bar';
import { UserMenu } from './user-menu';
import { MobileNav } from './mobile-nav';
import { HeaderShell } from './header-shell';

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
    <HeaderShell
      nav={NAV}
      logo={<Logo />}
      search={showSearch ? <SearchBar /> : undefined}
      mobile={<MobileNav items={NAV} isAuthed={!!user} />}
      auth={
        user ? (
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
            <Button variant="brand" size="sm" asChild>
              <Link href="/register">Join free</Link>
            </Button>
          </div>
        )
      }
    />
  );
}

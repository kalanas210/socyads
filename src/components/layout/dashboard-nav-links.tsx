'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingBag,
  MessageSquare,
  Video,
  Coins,
  Gift,
  Sparkles,
  Megaphone,
  BadgeCheck,
  Settings,
  ShieldCheck,
  Compass,
  Heart,
  Wand2,
  type LucideIcon,
} from 'lucide-react';
import { Role } from '@prisma/client';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}
interface NavSection {
  title: string | null;
  items: NavItem[];
}

function sectionsFor(role: Role): NavSection[] {
  const common: NavItem[] = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/orders', label: 'Orders', icon: ShoppingBag },
    { href: '/messages', label: 'Messages', icon: MessageSquare },
    { href: '/meetings', label: 'Meetings', icon: Video },
  ];
  const growth: NavItem[] = [
    { href: '/ai-tools', label: 'AI tools', icon: Wand2 },
    { href: '/points', label: 'Points', icon: Coins },
    { href: '/referrals', label: 'Referrals', icon: Gift },
  ];
  const settings: NavSection = { title: null, items: [{ href: '/settings', label: 'Settings', icon: Settings }] };

  if (role === Role.ADMIN) {
    return [
      { title: null, items: common },
      { title: 'Admin', items: [{ href: '/admin', label: 'Admin console', icon: ShieldCheck }] },
      { title: 'Growth', items: growth },
      settings,
    ];
  }
  if (role === Role.SELLER) {
    return [
      { title: null, items: common },
      {
        title: 'Selling',
        items: [
          { href: '/sell/gigs', label: 'My gigs', icon: Megaphone },
          { href: '/verify', label: 'Verification', icon: BadgeCheck },
        ],
      },
      { title: 'Growth', items: growth },
      settings,
    ];
  }
  return [
    { title: null, items: common },
    {
      title: 'Buying',
      items: [
        { href: '/ai-match', label: 'AI Match', icon: Sparkles },
        { href: '/explore', label: 'Explore', icon: Compass },
        { href: '/favorites', label: 'Saved', icon: Heart },
      ],
    },
    { title: 'Growth', items: growth },
    settings,
  ];
}

export function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-5">
      {sectionsFor(role).map((sec, i) => (
        <div key={i}>
          {sec.title && (
            <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {sec.title}
            </p>
          )}
          <div className="space-y-0.5">
            {sec.items.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== '/dashboard' && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                    active
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

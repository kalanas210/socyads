'use client';

import * as React from 'react';
import Link from 'next/link';
import { Menu, Coins, Bell } from 'lucide-react';
import type { Role } from '@prisma/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Logo } from '@/components/brand/logo';
import { NavLinks } from './dashboard-nav-links';
import { UserMenu, type MenuUser } from './user-menu';

export function DashboardTopbar({ user }: { user: MenuUser & { role: Role } }) {
  const [open, setOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur lg:px-8">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
            <Menu className="size-5" />
          </Button>
        </DialogTrigger>
        <DialogContent className="left-0 top-0 h-dvh max-w-[280px] translate-x-0 translate-y-0 gap-4 rounded-none data-[state=open]:animate-slide-up">
          <DialogTitle asChild>
            <div>
              <Logo />
            </div>
          </DialogTitle>
          <NavLinks role={user.role} onNavigate={() => setOpen(false)} />
        </DialogContent>
      </Dialog>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <Link
          href="/points"
          className="hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm shadow-soft transition hover:border-primary/40 sm:flex"
        >
          <Coins className="size-4 text-warning-foreground" />
          <span className="font-semibold">{user.pointsBalance.toLocaleString()}</span>
          <span className="text-muted-foreground">pts</span>
        </Link>
        <Button variant="ghost" size="icon" asChild aria-label="Notifications">
          <Link href="/notifications">
            <Bell className="size-5" />
          </Link>
        </Button>
        <UserMenu user={user} />
      </div>
    </header>
  );
}

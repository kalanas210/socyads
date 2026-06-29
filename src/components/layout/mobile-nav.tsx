'use client';

import * as React from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function MobileNav({
  items,
  isAuthed,
}: {
  items: { href: string; label: string }[];
  isAuthed: boolean;
}) {
  const [open, setOpen] = React.useState(false);

  // Lock scroll while the sheet is open.
  React.useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        className="grid size-10 place-items-center rounded-md text-foreground transition-colors hover:bg-secondary/70"
      >
        <Menu className="size-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
          />
          <div className="absolute inset-x-0 top-0 origin-top animate-slide-up border-b border-border bg-background p-5">
            <div className="flex items-center justify-between">
              <span className="font-display text-lg font-medium tracking-tight">Menu</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="grid size-10 place-items-center rounded-md text-foreground transition-colors hover:bg-secondary/70"
              >
                <X className="size-5" />
              </button>
            </div>
            <nav className="mt-4 flex flex-col">
              {items.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="border-b border-border/60 py-3 font-display text-xl text-foreground/90 transition-colors hover:text-primary"
                >
                  {n.label}
                </Link>
              ))}
            </nav>
            {!isAuthed && (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <Button variant="outline" asChild onClick={() => setOpen(false)}>
                  <Link href="/login">Log in</Link>
                </Button>
                <Button variant="default" asChild onClick={() => setOpen(false)}>
                  <Link href="/register">Join free</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

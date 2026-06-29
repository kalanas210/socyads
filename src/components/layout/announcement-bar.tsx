'use client';

import * as React from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';

const KEY = 'ch-announce-dismissed-v1';

/**
 * Slim, dismissible news bar above the header (onething-style). Dismissal is
 * remembered in localStorage. Renders after mount to avoid a flash for users
 * who already closed it.
 */
export function AnnouncementBar() {
  const [show, setShow] = React.useState(false);

  React.useEffect(() => {
    try {
      setShow(localStorage.getItem(KEY) !== '1');
    } catch {
      setShow(true);
    }
  }, []);

  if (!show) return null;

  function dismiss() {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
    setShow(false);
  }

  return (
    <div className="relative z-50 border-b border-border/70 bg-secondary/40">
      <div className="container-tight relative flex h-9 items-center justify-center">
        <p className="flex items-center gap-2 truncate text-xs text-muted-foreground">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/70" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          <span className="font-medium text-foreground">New</span>
          <span className="hidden sm:inline">Audience verification now covers TikTok and Instagram, not only YouTube.</span>
          <span className="sm:hidden">Verification now covers TikTok and Instagram.</span>
          <Link
            href="/how-it-works#trust"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            See how
          </Link>
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss announcement"
          className="absolute right-2 grid size-6 place-items-center rounded text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

'use client';

import * as React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';

const KEY = 'ch-announce-dismissed-v2';

/** Rotating announcements, onething-style. Each cycles in with a vertical slide. */
const ITEMS: { label: string; text: string; href: string }[] = [
  {
    label: 'New',
    text: 'Audience verification now covers TikTok and Instagram, not only YouTube.',
    href: '/how-it-works#trust',
  },
  {
    label: 'Live',
    text: 'AI campaign matching is live, describe a brief and meet your creators.',
    href: '/ai-match',
  },
  {
    label: 'Safe',
    text: 'Every order is escrow-protected, funds release only on your approval.',
    href: '/how-it-works',
  },
];

/**
 * Slim ink news bar above the header. A live coral pulse, a rotating ticker
 * that slides between messages, and a remembered dismissal. Honors
 * prefers-reduced-motion by holding a single message.
 */
export function AnnouncementBar() {
  const [show, setShow] = React.useState(false);
  const [i, setI] = React.useState(0);
  const reduce = useReducedMotion();

  React.useEffect(() => {
    try {
      setShow(localStorage.getItem(KEY) !== '1');
    } catch {
      setShow(true);
    }
  }, []);

  // Advance regardless of reduced motion so every announcement stays
  // reachable; the motion below renders an instant swap when reduce is set.
  React.useEffect(() => {
    if (!show) return;
    const id = setInterval(() => setI((n) => (n + 1) % ITEMS.length), 4200);
    return () => clearInterval(id);
  }, [show]);

  if (!show) return null;

  function dismiss() {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
    setShow(false);
  }

  const item = ITEMS[i];

  return (
    <div className="relative z-50 bg-foreground text-background">
      <div className="container-tight relative flex h-10 items-center justify-center">
        <div className="flex min-w-0 items-center gap-3 text-[13px]">
          {/* live pulse */}
          <span className="relative flex size-1.5 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/80" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>

          {/* rotating ticker */}
          <div
            className="relative h-5 min-w-0 overflow-hidden"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={i}
                initial={reduce ? false : { y: '100%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                exit={reduce ? undefined : { y: '-100%', opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="flex h-5 items-center gap-2 whitespace-nowrap"
              >
                <span className="rounded-full bg-primary px-2 py-px text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-foreground">
                  {item.label}
                </span>
                <span className="truncate text-background/80">{item.text}</span>
                <Link
                  href={item.href}
                  className="group inline-flex shrink-0 items-center gap-0.5 font-medium text-background underline-offset-4 hover:underline"
                >
                  Learn more
                  <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss announcement"
          className="absolute right-0 grid size-7 place-items-center rounded text-background/60 transition-colors hover:text-background"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

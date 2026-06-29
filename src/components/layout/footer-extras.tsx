'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';

/**
 * Oversized editorial wordmark (aurez-style). Letters rise in on scroll and
 * lift to the accent color on hover. Decorative, so it is aria-hidden, the
 * real brand name is announced by the footer <Logo />.
 */
export function FooterWordmark({ text = 'socyads' }: { text?: string }) {
  const reduce = useReducedMotion();
  const letters = text.split('');

  return (
    <div
      aria-hidden
      className="flex w-full select-none justify-center -tracking-[0.035em] font-editorial leading-[0.8]"
    >
      {letters.map((ch, idx) => (
        <motion.span
          key={`${ch}-${idx}`}
          initial={reduce ? false : { y: '42%', opacity: 0 }}
          whileInView={{ y: '0%', opacity: 1 }}
          viewport={{ once: true, margin: '0px 0px -8% 0px' }}
          transition={{
            duration: 0.7,
            ease: [0.22, 1, 0.36, 1],
            delay: reduce ? 0 : idx * 0.035,
          }}
          whileHover={reduce ? undefined : { y: -10, color: 'hsl(var(--primary))' }}
          className="cursor-default text-foreground/90"
          style={{ fontSize: 'clamp(3rem, 19.5vw, 20rem)' }}
        >
          {ch}
        </motion.span>
      ))}
    </div>
  );
}

/** Back-to-top control with a hover lift. */
export function BackToTop() {
  const reduce = useReducedMotion();
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })}
      className="group inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
    >
      Back to top
      <ArrowUp className="size-3.5 transition-transform group-hover:-translate-y-0.5" />
    </button>
  );
}

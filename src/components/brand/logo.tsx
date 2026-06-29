import Link from 'next/link';
import { cn } from '@/lib/utils';

/** socyads mark: a coral tile with three ascending "reach" bars (growth/signal). */
function Mark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid size-7 shrink-0 place-items-center rounded-[8px] bg-primary text-primary-foreground',
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none">
        <rect x="3.5" y="13" width="3.6" height="7" rx="1.8" fill="currentColor" />
        <rect x="10.2" y="9" width="3.6" height="11" rx="1.8" fill="currentColor" />
        <rect x="16.9" y="4.5" width="3.6" height="15.5" rx="1.8" fill="currentColor" />
      </svg>
    </span>
  );
}

/**
 * socyads wordmark: the reach-bars mark + a bold lowercase wordmark with the
 * accent landing on "ads". Reads on both the light marketing surface and the
 * dark app (colors come from tokens).
 */
export function Logo({
  className,
  href = '/',
  showText = true,
}: {
  className?: string;
  href?: string;
  showText?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn('group inline-flex items-center gap-2.5', className)}
      aria-label="socyads home"
    >
      <Mark />
      {showText && (
        <span className="font-display text-[19px] font-bold leading-none tracking-[-0.02em]">
          socy<span className="text-primary">ads</span>
        </span>
      )}
    </Link>
  );
}

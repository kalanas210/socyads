import Link from 'next/link';
import { cn } from '@/lib/utils';

/**
 * Wordmark: a compact amber monogram tile + a lowercase Fraunces wordmark.
 * No sparkle/AI iconography; the mark is a plain letterform for restraint.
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
      aria-label="CreatorHub home"
    >
      <span className="grid size-7 place-items-center rounded-[7px] bg-primary font-display text-[15px] font-semibold leading-none text-primary-foreground">
        c
      </span>
      {showText && (
        <span className="font-display text-[19px] font-medium leading-none tracking-tight">
          creator<span className="text-muted-foreground transition-colors group-hover:text-foreground">hub</span>
        </span>
      )}
    </Link>
  );
}

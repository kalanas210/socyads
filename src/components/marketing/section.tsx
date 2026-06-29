import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Small coral, uppercase, letter-spaced kicker with a leading hairline. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.2em] text-primary',
        className,
      )}
    >
      <span className="h-px w-6 bg-primary/60" aria-hidden />
      {children}
    </span>
  );
}

/** Editorial section header: kicker + expressive serif display title + optional lead. */
export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = 'left',
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  align?: 'left' | 'center';
  className?: string;
}) {
  return (
    <div className={cn(align === 'center' && 'mx-auto max-w-2xl text-center', className)}>
      {eyebrow ? <Eyebrow className={cn(align === 'center' && 'justify-center')}>{eyebrow}</Eyebrow> : null}
      <h2 className="mt-4 text-balance font-editorial text-4xl font-normal leading-[1.05] tracking-tight sm:text-5xl">
        {title}
      </h2>
      {lead ? (
        <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
          {lead}
        </p>
      ) : null}
    </div>
  );
}

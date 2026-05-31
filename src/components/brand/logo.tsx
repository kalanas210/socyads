import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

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
      className={cn('inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight', className)}
    >
      <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand to-primary text-primary-foreground shadow-soft">
        <Sparkles className="size-4" />
      </span>
      {showText && (
        <span>
          Creator<span className="text-primary">Hub</span>
        </span>
      )}
    </Link>
  );
}

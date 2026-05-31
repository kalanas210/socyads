import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Rating({
  value,
  count,
  showCount = true,
  className,
}: {
  value: number;
  count?: number;
  showCount?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-1 text-sm', className)}>
      <Star className="size-3.5 fill-warning text-warning" />
      <span className="font-semibold text-foreground">{value > 0 ? value.toFixed(1) : 'New'}</span>
      {showCount && count != null && value > 0 && (
        <span className="text-muted-foreground">({count})</span>
      )}
    </span>
  );
}

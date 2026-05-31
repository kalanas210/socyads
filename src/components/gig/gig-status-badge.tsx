import { GigStatus } from '@prisma/client';
import { Badge, type BadgeProps } from '@/components/ui/badge';

const MAP: Record<GigStatus, { label: string; variant: BadgeProps['variant'] }> = {
  DRAFT: { label: 'Draft', variant: 'muted' },
  PENDING: { label: 'In review', variant: 'warning' },
  ACTIVE: { label: 'Active', variant: 'success' },
  PAUSED: { label: 'Paused', variant: 'secondary' },
  DENIED: { label: 'Denied', variant: 'destructive' },
};

export function GigStatusBadge({ status }: { status: GigStatus }) {
  const s = MAP[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

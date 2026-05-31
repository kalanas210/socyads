import { OrderStatus, PaymentStatus } from '@prisma/client';
import { Badge, type BadgeProps } from '@/components/ui/badge';

const STATUS: Record<OrderStatus, { label: string; variant: BadgeProps['variant'] }> = {
  PENDING_REQUIREMENTS: { label: 'Awaiting requirements', variant: 'warning' },
  IN_PROGRESS: { label: 'In progress', variant: 'default' },
  DELIVERED: { label: 'Delivered', variant: 'brand' },
  REVISION_REQUESTED: { label: 'Revision requested', variant: 'warning' },
  COMPLETED: { label: 'Completed', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'muted' },
  DISPUTED: { label: 'Disputed', variant: 'destructive' },
};

const PAYMENT: Record<PaymentStatus, { label: string; variant: BadgeProps['variant'] }> = {
  UNPAID: { label: 'Unpaid', variant: 'muted' },
  ESCROW_HELD: { label: 'In escrow', variant: 'default' },
  RELEASED: { label: 'Released', variant: 'success' },
  REFUNDED: { label: 'Refunded', variant: 'muted' },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const s = STATUS[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const s = PAYMENT[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

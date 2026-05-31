'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CreditCard, Send, Check, RefreshCw, Flag, XCircle, Scale, Star } from 'lucide-react';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { postJson, ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';

export type Viewer = 'buyer' | 'seller' | 'admin';

export interface OrderActionData {
  id: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  revisionCount: number;
  maxRevisions: number;
  hasReview: boolean;
  checkoutUrl: string | null;
}

export function OrderActions({ order, viewer }: { order: OrderActionData; viewer: Viewer }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [dialog, setDialog] = React.useState<null | 'requirements' | 'deliver' | 'revision' | 'dispute' | 'review' | 'cancel'>(null);
  const [text, setText] = React.useState('');
  const [fileUrl, setFileUrl] = React.useState('');
  const [rating, setRating] = React.useState(5);

  async function run(action: string, url: string, body?: unknown) {
    setBusy(action);
    try {
      await postJson(url, body);
      toast.success('Done');
      setDialog(null);
      setText('');
      setFileUrl('');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  }

  const { status, paymentStatus } = order;
  const isBuyer = viewer === 'buyer';
  const isSeller = viewer === 'seller';
  const isAdmin = viewer === 'admin';
  const cancellable = ([OrderStatus.PENDING_REQUIREMENTS, OrderStatus.IN_PROGRESS, OrderStatus.REVISION_REQUESTED] as OrderStatus[]).includes(status);
  const disputable = ([OrderStatus.IN_PROGRESS, OrderStatus.DELIVERED, OrderStatus.REVISION_REQUESTED] as OrderStatus[]).includes(status);

  const actions: React.ReactNode[] = [];

  if (isBuyer && paymentStatus === PaymentStatus.UNPAID && order.checkoutUrl) {
    actions.push(
      <Button key="pay" asChild>
        <a href={order.checkoutUrl}>
          <CreditCard className="size-4" /> Complete payment
        </a>
      </Button>,
    );
  }
  if (isBuyer && status === OrderStatus.PENDING_REQUIREMENTS && paymentStatus === PaymentStatus.ESCROW_HELD) {
    actions.push(
      <Button key="req" onClick={() => setDialog('requirements')}>
        <Send className="size-4" /> Submit requirements
      </Button>,
    );
  }
  if (isSeller && (status === OrderStatus.IN_PROGRESS || status === OrderStatus.REVISION_REQUESTED)) {
    actions.push(
      <Button key="deliver" onClick={() => setDialog('deliver')}>
        <Send className="size-4" /> Deliver {status === OrderStatus.REVISION_REQUESTED ? 'revision' : 'work'}
      </Button>,
    );
  }
  if (isBuyer && status === OrderStatus.DELIVERED) {
    actions.push(
      <Button key="accept" variant="success" onClick={() => run('accept', `/api/orders/${order.id}/accept`)} disabled={busy === 'accept'}>
        {busy === 'accept' ? <Spinner /> : <Check className="size-4" />} Accept & release
      </Button>,
    );
    if (order.revisionCount < order.maxRevisions) {
      actions.push(
        <Button key="rev" variant="outline" onClick={() => setDialog('revision')}>
          <RefreshCw className="size-4" /> Request revision
        </Button>,
      );
    }
  }
  if (isBuyer && status === OrderStatus.COMPLETED && !order.hasReview) {
    actions.push(
      <Button key="review" onClick={() => setDialog('review')}>
        <Star className="size-4" /> Leave a review
      </Button>,
    );
  }
  if (isAdmin && status === OrderStatus.DISPUTED) {
    actions.push(
      <Button key="rel" variant="success" onClick={() => run('release', `/api/orders/${order.id}/resolve`, { resolution: 'RELEASE' })} disabled={busy === 'release'}>
        {busy === 'release' ? <Spinner /> : <Scale className="size-4" />} Release to seller
      </Button>,
      <Button key="ref" variant="destructive" onClick={() => run('refund', `/api/orders/${order.id}/resolve`, { resolution: 'REFUND' })} disabled={busy === 'refund'}>
        Refund buyer
      </Button>,
    );
  }
  if ((isBuyer || isSeller) && disputable) {
    actions.push(
      <Button key="dispute" variant="ghost" className="text-destructive" onClick={() => setDialog('dispute')}>
        <Flag className="size-4" /> Open dispute
      </Button>,
    );
  }
  if (isBuyer && cancellable) {
    actions.push(
      <Button key="cancel" variant="ghost" className="text-muted-foreground" onClick={() => setDialog('cancel')}>
        <XCircle className="size-4" /> Cancel order
      </Button>,
    );
  }

  if (actions.length === 0) {
    return <p className="text-sm text-muted-foreground">No actions available right now.</p>;
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">{actions}</div>

      {/* Requirements */}
      <SimpleDialog
        open={dialog === 'requirements'}
        onClose={() => setDialog(null)}
        title="Submit your requirements"
        description="Give the creator everything they need to start."
        confirmLabel="Submit"
        busy={busy === 'requirements'}
        disabled={text.trim().length < 5}
        onConfirm={() => run('requirements', `/api/orders/${order.id}/requirements`, { requirements: text })}
      >
        <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Brand, audience, key message, must-includes, links…" />
      </SimpleDialog>

      {/* Deliver */}
      <SimpleDialog
        open={dialog === 'deliver'}
        onClose={() => setDialog(null)}
        title="Deliver your work"
        description="Add a note and a delivery link (optional)."
        confirmLabel="Deliver"
        busy={busy === 'deliver'}
        onConfirm={() => run('deliver', `/api/orders/${order.id}/deliver`, { note: text, files: fileUrl ? [fileUrl] : [] })}
      >
        <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Here's the final deliverable…" />
        <Input className="mt-2" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="Delivery URL (e.g. https://…)" />
      </SimpleDialog>

      {/* Revision */}
      <SimpleDialog
        open={dialog === 'revision'}
        onClose={() => setDialog(null)}
        title="Request a revision"
        description={`You have ${order.maxRevisions - order.revisionCount} revision(s) left.`}
        confirmLabel="Request revision"
        busy={busy === 'revision'}
        disabled={text.trim().length < 3}
        onConfirm={() => run('revision', `/api/orders/${order.id}/revision`, { message: text })}
      >
        <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="What needs to change?" />
      </SimpleDialog>

      {/* Dispute */}
      <SimpleDialog
        open={dialog === 'dispute'}
        onClose={() => setDialog(null)}
        title="Open a dispute"
        description="An admin will review and resolve this order."
        confirmLabel="Open dispute"
        busy={busy === 'dispute'}
        disabled={text.trim().length < 5}
        onConfirm={() => run('dispute', `/api/orders/${order.id}/dispute`, { reason: text })}
      >
        <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Describe the issue…" />
      </SimpleDialog>

      {/* Cancel */}
      <SimpleDialog
        open={dialog === 'cancel'}
        onClose={() => setDialog(null)}
        title="Cancel this order?"
        description="If escrow is funded, the buyer will be refunded."
        confirmLabel="Cancel order"
        busy={busy === 'cancel'}
        onConfirm={() => run('cancel', `/api/orders/${order.id}/cancel`, { reason: text })}
      >
        <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Reason (optional)" />
      </SimpleDialog>

      {/* Review */}
      <SimpleDialog
        open={dialog === 'review'}
        onClose={() => setDialog(null)}
        title="Leave a review"
        description="How was your experience?"
        confirmLabel="Submit review"
        busy={busy === 'review'}
        disabled={text.trim().length < 3}
        onConfirm={() => run('review', `/api/reviews`, { orderId: order.id, rating, comment: text })}
      >
        <div className="mb-3 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`}>
              <Star className={cn('size-7', n <= rating ? 'fill-warning text-warning' : 'text-muted')} />
            </button>
          ))}
        </div>
        <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Share details of your experience…" />
      </SimpleDialog>
    </>
  );
}

function SimpleDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  busy,
  disabled,
  onConfirm,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  confirmLabel: string;
  busy?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onConfirm} disabled={busy || disabled}>
            {busy && <Spinner />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

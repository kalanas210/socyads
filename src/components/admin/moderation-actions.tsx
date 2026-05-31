'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { postJson, ApiError } from '@/lib/api-client';

export function ModerationActions({
  endpoint,
  rejectValue,
  rejectLabel,
  approveLabel = 'Approve',
}: {
  endpoint: string;
  rejectValue: 'REJECT' | 'DENY';
  rejectLabel: string;
  approveLabel?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState('');

  async function decide(decision: 'APPROVE' | 'REJECT' | 'DENY', r?: string) {
    setBusy(true);
    try {
      await postJson(endpoint, { decision, reason: r });
      toast.success('Done');
      setOpen(false);
      setReason('');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="success" onClick={() => decide('APPROVE')} disabled={busy}>
        {busy ? <Spinner /> : <Check className="size-4" />} {approveLabel}
      </Button>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)} disabled={busy}>
        <X className="size-4" /> {rejectLabel}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{rejectLabel}</DialogTitle>
          </DialogHeader>
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (shared with the seller)" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => decide(rejectValue, reason)} disabled={busy}>
              {busy && <Spinner />} {rejectLabel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

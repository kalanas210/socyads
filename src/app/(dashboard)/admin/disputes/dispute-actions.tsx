'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { postJson, ApiError } from '@/lib/api-client';

export function DisputeActions({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);

  async function resolve(resolution: 'RELEASE' | 'REFUND') {
    setBusy(resolution);
    try {
      await postJson(`/api/orders/${orderId}/resolve`, { resolution });
      toast.success(resolution === 'RELEASE' ? 'Released to seller' : 'Refunded to buyer');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="success" onClick={() => resolve('RELEASE')} disabled={busy !== null}>
        {busy === 'RELEASE' ? <Spinner /> : <Scale className="size-4" />} Release to seller
      </Button>
      <Button size="sm" variant="destructive" onClick={() => resolve('REFUND')} disabled={busy !== null}>
        {busy === 'REFUND' && <Spinner />} Refund buyer
      </Button>
    </div>
  );
}

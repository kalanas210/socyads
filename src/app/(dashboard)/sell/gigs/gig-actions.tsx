'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Play, Pause, Send } from 'lucide-react';
import { GigStatus } from '@prisma/client';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { patchJson, ApiError } from '@/lib/api-client';

export function GigActions({ id, status }: { id: string; status: GigStatus }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function run(action: 'SUBMIT' | 'PAUSE' | 'RESUME') {
    setBusy(true);
    try {
      await patchJson(`/api/gigs/${id}`, { action });
      toast.success('Updated');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  if (status === GigStatus.DRAFT || status === GigStatus.DENIED) {
    return (
      <Button size="sm" variant="outline" onClick={() => run('SUBMIT')} disabled={busy}>
        {busy ? <Spinner /> : <Send className="size-4" />} Submit
      </Button>
    );
  }
  if (status === GigStatus.ACTIVE) {
    return (
      <Button size="sm" variant="ghost" onClick={() => run('PAUSE')} disabled={busy}>
        {busy ? <Spinner /> : <Pause className="size-4" />} Pause
      </Button>
    );
  }
  if (status === GigStatus.PAUSED) {
    return (
      <Button size="sm" variant="outline" onClick={() => run('RESUME')} disabled={busy}>
        {busy ? <Spinner /> : <Play className="size-4" />} Resume
      </Button>
    );
  }
  return null;
}

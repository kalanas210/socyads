'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Rocket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { postJson, ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';

const DAY_OPTIONS = [3, 7, 14];

export function BoostButton({ gigId, pointsPerDay }: { gigId: string; pointsPerDay: number }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [days, setDays] = React.useState(7);
  const [busy, setBusy] = React.useState(false);

  async function boost() {
    setBusy(true);
    try {
      await postJson('/api/boosts', { gigId, days });
      toast.success('Gig boosted - it now appears in promoted slots');
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not boost');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="brand">
          <Rocket className="size-4" /> Boost
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Boost this gig</DialogTitle>
          <DialogDescription>
            Promote your gig into the labeled “Promoted” slots. Paid placement still respects a
            relevance floor.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-2">
          {DAY_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={cn(
                'rounded-xl border p-3 text-center transition',
                days === d ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:border-primary/40',
              )}
            >
              <p className="font-display text-lg font-bold">{d}d</p>
              <p className="text-xs text-muted-foreground">{(d * pointsPerDay).toLocaleString()} pts</p>
            </button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={boost} disabled={busy}>
            {busy && <Spinner />} Spend {(days * pointsPerDay).toLocaleString()} pts
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

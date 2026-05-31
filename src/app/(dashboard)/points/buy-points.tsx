'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { Coins } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { postJson, ApiError } from '@/lib/api-client';

const BUNDLES = [500, 1000, 5000, 10000];

export function BuyPoints({ pointsPerUsd }: { pointsPerUsd: number }) {
  const [busy, setBusy] = React.useState<number | null>(null);

  async function buy(points: number) {
    setBusy(points);
    try {
      const { checkoutUrl } = await postJson<{ checkoutUrl: string }>('/api/points/purchase', { points });
      window.location.href = checkoutUrl;
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not start checkout');
      setBusy(null);
    }
  }

  return (
    <Card className="p-5">
      <h2 className="mb-1 font-display font-semibold">Buy points</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Points power AI tools and gig boosts. Spend-only — they're never cashable.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BUNDLES.map((points) => (
          <button
            key={points}
            onClick={() => buy(points)}
            disabled={busy !== null}
            className="rounded-xl border p-4 text-center transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card disabled:opacity-50"
          >
            <Coins className="mx-auto mb-1 size-5 text-warning-foreground" />
            <p className="font-display text-lg font-bold">{points.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">${(points / pointsPerUsd).toFixed(0)}</p>
            {busy === points && <Spinner className="mx-auto mt-1" />}
          </button>
        ))}
      </div>
    </Card>
  );
}

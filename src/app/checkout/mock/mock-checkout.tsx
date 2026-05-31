'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { Lock, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Logo } from '@/components/brand/logo';
import { postJson, ApiError } from '@/lib/api-client';
import { formatMoney } from '@/lib/money';

export function MockCheckout() {
  const params = useSearchParams();
  const orderId = params.get('orderId') ?? '';
  const amount = Number(params.get('amount') ?? '0');
  const currency = params.get('currency') ?? 'USD';
  const purpose = params.get('purpose') ?? 'order';
  const returnUrl = params.get('returnUrl') ?? `/orders/${orderId}`;
  const [busy, setBusy] = React.useState<'paid' | 'failed' | null>(null);

  async function confirm(outcome: 'paid' | 'failed') {
    setBusy(outcome);
    try {
      if (purpose === 'points') {
        if (outcome === 'paid') {
          await postJson('/api/points/confirm', { points: Number(params.get('points') ?? '0') });
        }
        window.location.href = '/points';
        return;
      }
      await postJson('/api/payments/mock/confirm', { orderId, outcome });
      window.location.href = outcome === 'paid' ? returnUrl : `/orders/${orderId}`;
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Payment failed');
      setBusy(null);
    }
  }

  return (
    <Card className="w-full max-w-md p-6 shadow-lift">
      <div className="mb-4 flex items-center justify-between">
        <Logo href="/" />
        <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning-foreground">
          DEV GATEWAY
        </span>
      </div>

      <div className="rounded-xl border bg-secondary/40 p-5 text-center">
        <p className="text-sm text-muted-foreground">
          {purpose === 'points' ? 'Buy points' : 'Pay for your order'}
        </p>
        <p className="mt-1 font-display text-4xl font-bold">{formatMoney(amount, currency)}</p>
        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5 text-success" /> Held safely in escrow
        </p>
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        This is a simulated payment gateway. No real card is charged. In production this is PayHere,
        WEBXPAY, Coinbase Commerce, Binance Pay, or CoinPayments.
      </p>

      <div className="mt-5 space-y-2">
        <Button className="w-full" size="lg" onClick={() => confirm('paid')} disabled={busy !== null}>
          {busy === 'paid' ? <Spinner /> : <Lock className="size-4" />} Pay {formatMoney(amount, currency)}
        </Button>
        <Button variant="ghost" className="w-full" onClick={() => confirm('failed')} disabled={busy !== null}>
          Simulate failed payment
        </Button>
      </div>
    </Card>
  );
}

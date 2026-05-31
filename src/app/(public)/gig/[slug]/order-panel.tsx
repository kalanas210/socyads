'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Clock, RefreshCw, Check, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import type { PackageTier } from '@prisma/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Spinner } from '@/components/ui/spinner';
import { formatMoney } from '@/lib/money';
import { postJson, ApiError } from '@/lib/api-client';

export interface PanelPackage {
  tier: PackageTier;
  title: string;
  description: string;
  priceCents: number;
  deliveryDays: number;
  revisions: number;
  features: string[];
}

const TIER_LABEL: Record<PackageTier, string> = { BASIC: 'Basic', STANDARD: 'Standard', PREMIUM: 'Premium' };

export function GigOrderPanel({
  gigId,
  sellerId,
  slug,
  packages,
}: {
  gigId: string;
  sellerId: string;
  slug: string;
  packages: PanelPackage[];
}) {
  const router = useRouter();
  const defaultTier = packages.find((p) => p.tier === 'STANDARD')?.tier ?? packages[0]?.tier ?? 'BASIC';
  const [tier, setTier] = React.useState<PackageTier>(defaultTier);
  const [loading, setLoading] = React.useState<'order' | 'contact' | null>(null);

  async function order() {
    setLoading('order');
    try {
      const { checkoutUrl } = await postJson<{ checkoutUrl: string }>('/api/orders', {
        gigId,
        packageTier: tier,
      });
      window.location.href = checkoutUrl;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/gig/${slug}`)}`);
        return;
      }
      toast.error(err instanceof ApiError ? err.message : 'Could not start your order');
      setLoading(null);
    }
  }

  async function contact() {
    setLoading('contact');
    try {
      const { conversationId } = await postJson<{ conversationId: string }>('/api/conversations', {
        participantId: sellerId,
      });
      router.push(`/messages/${conversationId}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/gig/${slug}`)}`);
        return;
      }
      toast.error(err instanceof ApiError ? err.message : 'Could not open chat');
      setLoading(null);
    }
  }

  return (
    <Card className="overflow-hidden">
      <Tabs value={tier} onValueChange={(v) => setTier(v as PackageTier)}>
        <TabsList className="grid w-full grid-cols-3 rounded-none border-b bg-transparent p-0">
          {packages.map((p) => (
            <TabsTrigger
              key={p.tier}
              value={p.tier}
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
            >
              {TIER_LABEL[p.tier]}
            </TabsTrigger>
          ))}
        </TabsList>

        {packages.map((p) => (
          <TabsContent key={p.tier} value={p.tier} className="mt-0 p-5">
            <div className="flex items-baseline justify-between">
              <h3 className="font-display font-semibold">{p.title}</h3>
              <span className="font-display text-2xl font-bold">{formatMoney(p.priceCents)}</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>

            <div className="mt-4 flex gap-4 text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-4 text-muted-foreground" /> {p.deliveryDays}-day delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="size-4 text-muted-foreground" />{' '}
                {p.revisions >= 99 ? 'Unlimited' : p.revisions} revisions
              </span>
            </div>

            <ul className="mt-4 space-y-2">
              {p.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" />
                  {f}
                </li>
              ))}
            </ul>

            <Button className="mt-5 w-full" size="lg" onClick={order} disabled={loading !== null}>
              {loading === 'order' && <Spinner />}
              Continue ({formatMoney(p.priceCents)})
            </Button>
            <Button
              variant="outline"
              className="mt-2 w-full"
              onClick={contact}
              disabled={loading !== null}
            >
              {loading === 'contact' ? <Spinner /> : <MessageSquare className="size-4" />}
              Contact seller
            </Button>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Payment is held in escrow and released when you approve the work.
            </p>
          </TabsContent>
        ))}
      </Tabs>
    </Card>
  );
}

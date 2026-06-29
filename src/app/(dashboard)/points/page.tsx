import type { Metadata } from 'next';
import { format } from 'date-fns';
import { Coins } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { getPointsData } from '@/lib/services/points-service';
import { BuyPoints } from './buy-points';
import { Card } from '@/components/ui/card';
import { env } from '@/lib/env';
import { PointsReason } from '@prisma/client';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Points' };
export const dynamic = 'force-dynamic';

const REASON_LABEL: Record<PointsReason, string> = {
  PURCHASE: 'Purchase',
  REFERRAL_REWARD: 'Referral reward',
  AI_USAGE: 'AI usage',
  BOOST_SPEND: 'Gig boost',
  ADMIN_ADJUST: 'Admin adjustment',
  SIGNUP_BONUS: 'Welcome bonus',
};

export default async function PointsPage() {
  const user = (await getCurrentUser())!;
  const { balance, ledger } = await getPointsData(user.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="flex items-center justify-between bg-gradient-to-br from-brand/5 to-primary/5 p-6">
        <div>
          <p className="text-sm text-muted-foreground">Your balance</p>
          <p className="font-display text-4xl font-bold">{balance.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">points</p>
        </div>
        <div className="grid size-14 place-items-center rounded-2xl bg-brand/10 text-brand">
          <Coins className="size-7" />
        </div>
      </Card>

      <BuyPoints pointsPerUsd={env.POINTS_PER_USD} />

      <div>
        <h2 className="mb-3 font-display text-lg font-semibold">History</h2>
        <Card className="divide-y">
          {ledger.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No transactions yet.</p>
          ) : (
            ledger.map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{REASON_LABEL[e.reason]}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {e.memo || '-'} · {format(e.createdAt, 'PP')}
                  </p>
                </div>
                <div className="text-right">
                  <p className={cn('font-display font-bold', e.delta >= 0 ? 'text-success' : 'text-foreground')}>
                    {e.delta >= 0 ? '+' : ''}
                    {e.delta.toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground">bal {e.balanceAfter.toLocaleString()}</p>
                </div>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}

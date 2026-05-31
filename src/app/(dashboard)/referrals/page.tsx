import type { Metadata } from 'next';
import { Gift, Users, Clock, Coins } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { getReferralData } from '@/lib/services/referral-service';
import { ReferralShare } from './referral-share';
import { StatCard } from '@/components/ui/stat-card';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { env } from '@/lib/env';
import { initials } from '@/lib/utils';
import { ReferralStatus } from '@prisma/client';

export const metadata: Metadata = { title: 'Referrals' };
export const dynamic = 'force-dynamic';

const STATUS: Record<ReferralStatus, { label: string; variant: 'success' | 'warning' | 'muted' }> = {
  REWARDED: { label: 'Rewarded', variant: 'success' },
  QUALIFIED: { label: 'Qualified', variant: 'warning' },
  PENDING: { label: 'Pending first order', variant: 'muted' },
};

export default async function ReferralsPage() {
  const user = (await getCurrentUser())!;
  const data = await getReferralData(user.id);
  const link = `${env.APP_URL}/register?ref=${data.code}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Refer & earn</h1>
        <p className="text-sm text-muted-foreground">
          Earn {env.REFERRAL_REWARD_POINTS} points when someone you refer completes their first order.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Rewarded" value={data.rewardedCount} icon={Users} tone="success" />
        <StatCard label="Pending" value={data.pendingCount} icon={Clock} tone="warning" />
        <StatCard label="Points earned" value={data.totalEarned.toLocaleString()} icon={Coins} tone="brand" />
      </div>

      <Card className="p-5">
        <h2 className="mb-3 font-display font-semibold">Share your link</h2>
        <ReferralShare code={data.code} link={link} />
      </Card>

      <div>
        <h2 className="mb-3 font-display text-lg font-semibold">Your referrals</h2>
        {data.referrals.length === 0 ? (
          <EmptyState icon={Gift} title="No referrals yet" description="Share your link to start earning points." />
        ) : (
          <Card className="divide-y">
            {data.referrals.map((r) => (
              <div key={r.id} className="flex items-center gap-3 p-4">
                <Avatar className="size-9">
                  {r.referred?.avatarUrl && <AvatarImage src={r.referred.avatarUrl} alt={r.referred.name} />}
                  <AvatarFallback>{r.referred ? initials(r.referred.name) : '?'}</AvatarFallback>
                </Avatar>
                <p className="flex-1 truncate text-sm font-medium">{r.referred?.name ?? 'Pending signup'}</p>
                <Badge variant={STATUS[r.status].variant}>{STATUS[r.status].label}</Badge>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}

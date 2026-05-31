import { TrendingUp, DollarSign, UserPlus, Coins, Rocket } from 'lucide-react';
import { getAnalytics } from '@/lib/services/analytics-service';
import { RevenueArea, SignupsBar, DistributionPie } from '@/components/admin/charts';
import { StatCard } from '@/components/ui/stat-card';
import { Card } from '@/components/ui/card';
import { formatMoney } from '@/lib/money';

export const dynamic = 'force-dynamic';

const GIG_LABEL: Record<string, string> = {
  ACTIVE: 'Active',
  PENDING: 'Pending',
  DRAFT: 'Draft',
  PAUSED: 'Paused',
  DENIED: 'Denied',
};
const TIER_LABEL: Record<string, string> = {
  API_VERIFIED: 'API-verified',
  LIVE_VERIFIED: 'Live-verified',
  SELF_REPORTED: 'Self-reported',
};

export default async function AdminAnalyticsPage() {
  const a = await getAnalytics(30);
  const pointsData = [
    { name: 'Minted', value: a.points.minted },
    { name: 'Spent', value: a.points.spent },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="GMV (30d)" value={formatMoney(a.totals.gmvCents)} icon={TrendingUp} tone="brand" />
        <StatCard label="Revenue (30d)" value={formatMoney(a.totals.revenueCents)} icon={DollarSign} tone="success" />
        <StatCard label="Signups (30d)" value={a.totals.signups} icon={UserPlus} />
        <StatCard label="Boost revenue" value={`${a.boosts.pointsSpent.toLocaleString()} pts`} icon={Rocket} tone="warning" />
      </div>

      <Card className="p-5">
        <h2 className="mb-4 font-display font-semibold">GMV & commission revenue</h2>
        <RevenueArea data={a.series} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 font-display font-semibold">User growth</h2>
          <SignupsBar data={a.series} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-display font-semibold">Gig status</h2>
          <DistributionPie data={a.gigStatus.map((g) => ({ name: GIG_LABEL[g.status] ?? g.status, value: g.count }))} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 font-display font-semibold">Verification mix</h2>
          <DistributionPie data={a.verification.map((v) => ({ name: TIER_LABEL[v.tier] ?? v.tier, value: v.count }))} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-1 font-display font-semibold">Points economy</h2>
          <p className="mb-3 text-xs text-muted-foreground">Closed-loop, spend-only currency.</p>
          <DistributionPie data={pointsData} />
          <div className="mt-2 flex items-center justify-center gap-2 text-sm">
            <Coins className="size-4 text-muted-foreground" />
            <span className="font-medium text-success">{a.points.minted.toLocaleString()} minted</span>
            <span className="text-muted-foreground">·</span>
            <span className="font-medium">{a.points.spent.toLocaleString()} spent</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

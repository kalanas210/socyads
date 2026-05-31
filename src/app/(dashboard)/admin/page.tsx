import Link from 'next/link';
import { TrendingUp, DollarSign, Users, Megaphone, ShieldAlert, BadgeCheck } from 'lucide-react';
import { adminSummary } from '@/lib/services/dashboard-service';
import { StatCard } from '@/components/ui/stat-card';
import { Card } from '@/components/ui/card';
import { formatMoney } from '@/lib/money';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const s = await adminSummary();
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="GMV" value={formatMoney(s.gmvCents)} icon={TrendingUp} tone="brand" />
        <StatCard label="Commission revenue" value={formatMoney(s.revenueCents)} icon={DollarSign} tone="success" />
        <StatCard label="Users" value={s.users} icon={Users} />
        <StatCard label="Approved sellers" value={s.sellers} icon={BadgeCheck} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <QueueCard href="/admin/applications" label="Pending applications" count={s.pendingApps} icon={Users} />
        <QueueCard href="/admin/gigs" label="Gigs awaiting moderation" count={s.pendingGigs} icon={Megaphone} />
        <QueueCard href="/admin/disputes" label="Open disputes" count={s.disputes} icon={ShieldAlert} />
      </div>
    </div>
  );
}

function QueueCard({ href, label, count, icon: Icon }: { href: string; label: string; count: number; icon: typeof Users }) {
  return (
    <Link href={href}>
      <Card className="flex items-center justify-between p-5 transition hover:shadow-card">
        <div>
          <p className="font-display text-3xl font-bold">{count}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
        <div className="grid size-11 place-items-center rounded-lg bg-secondary">
          <Icon className="size-5" />
        </div>
      </Card>
    </Link>
  );
}

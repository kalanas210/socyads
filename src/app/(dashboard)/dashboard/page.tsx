import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ShoppingBag,
  CheckCircle2,
  Wallet,
  Heart,
  Megaphone,
  Clock,
  TrendingUp,
  Users,
  DollarSign,
  ShieldAlert,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { buyerDashboard, sellerDashboard, adminSummary } from '@/lib/services/dashboard-service';
import { StatCard } from '@/components/ui/stat-card';
import { OrderList } from '@/components/order/order-list';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatMoney } from '@/lib/money';
import { Role } from '@prisma/client';

export const metadata: Metadata = { title: 'Dashboard' };
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = (await getCurrentUser())!;

  if (user.role === Role.ADMIN) return <AdminDash name={user.name} />;
  if (user.role === Role.SELLER) return <SellerDash userId={user.id} name={user.name} />;
  return <BuyerDash userId={user.id} name={user.name} />;
}

function Greeting({ name, sub }: { name: string; sub: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-2xl font-bold">Welcome back, {name.split(' ')[0]} 👋</h1>
      <p className="text-sm text-muted-foreground">{sub}</p>
    </div>
  );
}

async function BuyerDash({ userId, name }: { userId: string; name: string }) {
  const d = await buyerDashboard(userId);
  return (
    <div>
      <Greeting name={name} sub="Here's what's happening with your campaigns." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active orders" value={d.active} icon={ShoppingBag} />
        <StatCard label="Completed" value={d.completed} icon={CheckCircle2} tone="success" />
        <StatCard label="Total spent" value={formatMoney(d.spentCents)} icon={Wallet} tone="brand" />
        <StatCard label="Favorites" value={d.favorites} icon={Heart} tone="warning" />
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Recent orders</h2>
        <Link href="/orders" className="text-sm font-medium text-primary hover:underline">
          View all
        </Link>
      </div>
      <div className="mt-3">
        {d.recent.length ? (
          <OrderList orders={d.recent} perspective="buyer" />
        ) : (
          <EmptyState
            icon={Sparkles}
            title="No orders yet"
            description="Find a verified creator and place your first order."
            action={
              <Button asChild>
                <Link href="/explore">Explore creators</Link>
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}

async function SellerDash({ userId, name }: { userId: string; name: string }) {
  const d = await sellerDashboard(userId);
  const notApproved = d.profile && d.profile.applicationStatus !== 'APPROVED';

  return (
    <div>
      <Greeting name={name} sub="Track your gigs, orders, and earnings." />

      {notApproved && (
        <Card className="mb-6 border-warning/40 bg-warning/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">Complete your seller application</p>
              <p className="text-sm text-muted-foreground">
                Your application is{' '}
                <Badge variant="warning">{d.profile?.applicationStatus.toLowerCase()}</Badge>. Finish
                it to start publishing gigs.
              </p>
            </div>
            <Button asChild>
              <Link href="/sell/apply">Continue application</Link>
            </Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total earnings" value={formatMoney(d.profile?.totalEarningsCents ?? 0)} icon={DollarSign} tone="success" />
        <StatCard label="Active gigs" value={d.activeGigs} icon={Megaphone} />
        <StatCard label="In progress" value={d.inProgress} icon={Clock} tone="brand" />
        <StatCard label="Needs requirements" value={d.pending} icon={ShoppingBag} tone="warning" />
      </div>

      <div className="mt-8 flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Recent orders</h2>
        <Link href="/sell/gigs" className="text-sm font-medium text-primary hover:underline">
          Manage gigs
        </Link>
      </div>
      <div className="mt-3">
        {d.recent.length ? (
          <OrderList orders={d.recent} perspective="seller" />
        ) : (
          <EmptyState
            icon={Megaphone}
            title="No orders yet"
            description="Publish a gig to start receiving orders."
            action={
              <Button asChild>
                <Link href="/sell/gigs/new">Create a gig</Link>
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}

async function AdminDash({ name }: { name: string }) {
  const s = await adminSummary();
  return (
    <div>
      <Greeting name={name} sub="Platform health at a glance." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="GMV" value={formatMoney(s.gmvCents)} icon={TrendingUp} tone="brand" />
        <StatCard label="Commission revenue" value={formatMoney(s.revenueCents)} icon={DollarSign} tone="success" />
        <StatCard label="Users" value={s.users} icon={Users} />
        <StatCard label="Active gigs" value={s.activeGigs} icon={Megaphone} />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <ActionCard href="/admin/applications" label="Seller applications" count={s.pendingApps} icon={Users} />
        <ActionCard href="/admin/gigs" label="Gigs to moderate" count={s.pendingGigs} icon={Megaphone} />
        <ActionCard href="/admin/disputes" label="Open disputes" count={s.disputes} icon={ShieldAlert} />
      </div>
      <div className="mt-6">
        <Button asChild>
          <Link href="/admin">
            Open admin console <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

function ActionCard({
  href,
  label,
  count,
  icon: Icon,
}: {
  href: string;
  label: string;
  count: number;
  icon: typeof Users;
}) {
  return (
    <Link href={href}>
      <Card className="flex items-center gap-4 p-5 transition hover:shadow-card">
        <div className="grid size-11 place-items-center rounded-lg bg-secondary">
          <Icon className="size-5" />
        </div>
        <div>
          <p className="font-display text-xl font-bold">{count}</p>
          <p className="text-sm text-muted-foreground">{label}</p>
        </div>
      </Card>
    </Link>
  );
}

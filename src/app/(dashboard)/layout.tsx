import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { DashboardSidebar } from '@/components/layout/dashboard-sidebar';
import { DashboardTopbar } from '@/components/layout/dashboard-topbar';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <div className="min-h-dvh bg-muted/30">
      <DashboardSidebar role={user.role} />
      <div className="flex min-h-dvh flex-col lg:pl-60">
        <DashboardTopbar
          user={{
            name: user.name,
            email: user.email,
            avatarUrl: user.avatarUrl,
            role: user.role,
            pointsBalance: user.pointsBalance,
          }}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

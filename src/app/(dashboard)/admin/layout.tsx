import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { Role } from '@prisma/client';
import { AdminTabs } from './admin-tabs';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || user.role !== Role.ADMIN) redirect('/dashboard');

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-3 font-display text-2xl font-bold">Admin console</h1>
      <AdminTabs />
      {children}
    </div>
  );
}

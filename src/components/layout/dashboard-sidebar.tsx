import { Logo } from '@/components/brand/logo';
import { NavLinks } from './dashboard-nav-links';
import type { Role } from '@prisma/client';

export function DashboardSidebar({ role }: { role: Role }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-background lg:flex">
      <div className="flex h-16 items-center border-b px-5">
        <Logo />
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto p-3">
        <NavLinks role={role} />
      </div>
    </aside>
  );
}

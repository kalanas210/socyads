import { Search } from 'lucide-react';
import { listUsers } from '@/lib/services/admin-service';
import { UserActiveToggle } from './user-actions';
import { Card } from '@/components/ui/card';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { initials } from '@/lib/utils';
import type { Role } from '@prisma/client';

export const dynamic = 'force-dynamic';

const ROLE_VARIANT: Record<Role, BadgeProps['variant']> = {
  BUYER: 'secondary',
  SELLER: 'default',
  ADMIN: 'brand',
};

type SP = Record<string, string | string[] | undefined>;

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const users = await listUsers(q);

  return (
    <div>
      <form className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search users…"
          className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </form>

      <Card className="divide-y">
        {users.map((u) => (
          <div key={u.id} className="flex items-center gap-3 p-4">
            <Avatar className="size-9">
              <AvatarFallback>{initials(u.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate font-medium">{u.name}</p>
                <Badge variant={ROLE_VARIANT[u.role]}>{u.role.toLowerCase()}</Badge>
                {!u.isActive && <Badge variant="destructive">deactivated</Badge>}
              </div>
              <p className="truncate text-xs text-muted-foreground">{u.email} · {u.pointsBalance.toLocaleString()} pts</p>
            </div>
            <UserActiveToggle id={u.id} active={u.isActive} />
          </div>
        ))}
      </Card>
    </div>
  );
}

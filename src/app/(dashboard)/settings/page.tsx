import type { Metadata } from 'next';
import { format } from 'date-fns';
import { getCurrentUser } from '@/lib/auth/session';
import { LogoutButton } from './logout-button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { initials } from '@/lib/utils';

export const metadata: Metadata = { title: 'Settings' };
export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const user = (await getCurrentUser())!;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-bold">Settings</h1>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.name} />}
            <AvatarFallback className="text-lg">{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-display text-lg font-semibold">{user.name}</p>
              <Badge variant="brand">{user.role.toLowerCase()}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-3 border-t pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Member since</dt>
            <dd className="font-medium">{format(user.createdAt, 'PP')}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Points balance</dt>
            <dd className="font-medium">{user.pointsBalance.toLocaleString()}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Referral code</dt>
            <dd className="font-mono font-medium">{user.referralCode}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Email verified</dt>
            <dd className="font-medium">{user.emailVerified ? 'Yes' : 'Pending'}</dd>
          </div>
        </dl>
      </Card>

      <Card className="flex items-center justify-between p-6">
        <div>
          <p className="font-medium">Sign out</p>
          <p className="text-sm text-muted-foreground">Log out of CreatorHub on this device.</p>
        </div>
        <LogoutButton />
      </Card>
    </div>
  );
}

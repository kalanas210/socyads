import type { Metadata } from 'next';
import Link from 'next/link';
import { format, isPast } from 'date-fns';
import { Video, Calendar, BadgeCheck } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { listMeetings, getSchedulableContacts } from '@/lib/services/meeting-service';
import { getVerificationData } from '@/lib/services/seller-service';
import { ScheduleMeeting } from './schedule-meeting';
import { PLATFORM_LABEL } from '@/components/platform-icon';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { initials } from '@/lib/utils';

export const metadata: Metadata = { title: 'Meetings' };
export const dynamic = 'force-dynamic';

const PURPOSE_LABEL = { VERIFICATION: 'Verification', BRIEFING: 'Briefing', GENERAL: 'General' } as const;

export default async function MeetingsPage() {
  const user = (await getCurrentUser())!;
  const [meetings, contacts, profile] = await Promise.all([
    listMeetings(user.id),
    getSchedulableContacts(user.id),
    user.role === 'SELLER' ? getVerificationData(user.id) : Promise.resolve(null),
  ]);
  const accounts = (profile?.socialAccounts ?? []).map((a) => ({ id: a.id, label: `${PLATFORM_LABEL[a.platform]} ${a.handle}` }));

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Meetings</h1>
        <ScheduleMeeting contacts={contacts} accounts={accounts} />
      </div>

      {meetings.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No meetings scheduled"
          description="Schedule a briefing or a verification screen-share with a creator or buyer."
        />
      ) : (
        <div className="space-y-3">
          {meetings.map((m) => {
            const other = m.buyerId === user.id ? m.seller : m.buyer;
            const past = isPast(m.scheduledAt) && m.status !== 'SCHEDULED' && m.status !== 'LIVE';
            return (
              <Card key={m.id} className="flex flex-wrap items-center gap-4 p-4">
                <Avatar className="size-10">
                  {other.avatarUrl && <AvatarImage src={other.avatarUrl} alt={other.name} />}
                  <AvatarFallback>{initials(other.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{other.name}</p>
                    <Badge variant={m.purpose === 'VERIFICATION' ? 'warning' : 'secondary'}>
                      {m.purpose === 'VERIFICATION' && <BadgeCheck className="size-3" />}
                      {PURPOSE_LABEL[m.purpose]}
                    </Badge>
                  </div>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="size-3" /> {format(m.scheduledAt, 'PPp')} · {m.durationMins} min
                  </p>
                </div>
                <Badge variant={m.status === 'COMPLETED' ? 'success' : m.status === 'CANCELLED' ? 'muted' : 'default'}>
                  {m.status.toLowerCase()}
                </Badge>
                {!past && m.status !== 'COMPLETED' && m.status !== 'CANCELLED' && m.roomId && (
                  <Button size="sm" asChild>
                    <Link href={`/meetings/room/${m.roomId}`}>
                      <Video className="size-4" /> Join
                    </Link>
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

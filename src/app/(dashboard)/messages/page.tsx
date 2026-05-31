import type { Metadata } from 'next';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { MessageSquare } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { listConversations } from '@/lib/services/conversation-service';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { Badge } from '@/components/ui/badge';
import { initials } from '@/lib/utils';

export const metadata: Metadata = { title: 'Messages' };
export const dynamic = 'force-dynamic';

export default async function MessagesPage() {
  const user = (await getCurrentUser())!;
  const conversations = await listConversations(user.id);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 font-display text-2xl font-bold">Messages</h1>
      {conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Message a creator from a gig page to start a conversation."
        />
      ) : (
        <div className="divide-y rounded-xl border bg-card">
          {conversations.map((c) => (
            <Link key={c.id} href={`/messages/${c.id}`} className="flex items-center gap-3 p-4 transition hover:bg-secondary/50">
              <Avatar className="size-11">
                {c.other.avatarUrl && <AvatarImage src={c.other.avatarUrl} alt={c.other.name} />}
                <AvatarFallback>{initials(c.other.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium">{c.other.name}</p>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatDistanceToNow(c.lastMessageAt, { addSuffix: true })}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm text-muted-foreground">{c.lastMessage ?? 'No messages yet'}</p>
                  {c.unread > 0 && <Badge>{c.unread}</Badge>}
                </div>
                {c.orderNumber && <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{c.orderNumber}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { getConversationForUser } from '@/lib/services/conversation-service';
import { ChatThread } from '@/components/chat/chat-thread';
import { AppError } from '@/server/errors';

export const metadata: Metadata = { title: 'Conversation' };
export const dynamic = 'force-dynamic';

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = (await getCurrentUser())!;

  let conv;
  try {
    conv = await getConversationForUser(user.id, id);
  } catch (err) {
    if (err instanceof AppError && (err.status === 404 || err.status === 403)) notFound();
    throw err;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/messages" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All messages
      </Link>
      <ChatThread
        conversationId={conv.id}
        currentUserId={user.id}
        other={{ name: conv.other.name, avatarUrl: conv.other.avatarUrl }}
        initialMessages={conv.messages.map((m) => ({
          id: m.id,
          senderId: m.senderId,
          body: m.body,
          createdAt: m.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}

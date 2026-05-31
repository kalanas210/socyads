'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { Send, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { postJson, ApiError } from '@/lib/api-client';
import { initials, cn } from '@/lib/utils';

export interface ChatMessageData {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export function ChatThread({
  conversationId,
  currentUserId,
  initialMessages,
  other,
}: {
  conversationId: string;
  currentUserId: string;
  initialMessages: ChatMessageData[];
  other: { name: string; avatarUrl: string | null };
}) {
  const [messages, setMessages] = React.useState<ChatMessageData[]>(initialMessages);
  const [text, setText] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const endRef = React.useRef<HTMLDivElement>(null);

  const append = React.useCallback((m: ChatMessageData) => {
    setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
  }, []);

  React.useEffect(() => {
    const es = new EventSource(`/api/realtime/stream?channel=conversation:${conversationId}`);
    es.onmessage = (e) => {
      try {
        const payload = JSON.parse(e.data) as { event: string; data: ChatMessageData };
        if (payload.event === 'message') append(payload.data);
      } catch {
        /* ignore keep-alive comments */
      }
    };
    es.onerror = () => es.close();
    return () => es.close();
  }, [conversationId, append]);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setSending(true);
    setText('');
    try {
      const msg = await postJson<ChatMessageData>(`/api/conversations/${conversationId}/messages`, { body });
      append({ ...msg, createdAt: typeof msg.createdAt === 'string' ? msg.createdAt : new Date().toISOString() });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not send');
      setText(body);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-[calc(100dvh-13rem)] flex-col rounded-xl border bg-card">
      <div className="flex items-center gap-3 border-b p-4">
        <Avatar className="size-9">
          {other.avatarUrl && <AvatarImage src={other.avatarUrl} alt={other.name} />}
          <AvatarFallback>{initials(other.name)}</AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-semibold">{other.name}</p>
          <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <ShieldCheck className="size-3" /> Contact details are auto-hidden
          </p>
        </div>
      </div>

      <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Say hello — start the conversation.
          </p>
        )}
        {messages.map((m) => {
          const mine = m.senderId === currentUserId;
          return (
            <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[78%] rounded-2xl px-3.5 py-2 text-sm',
                  mine ? 'rounded-br-sm bg-primary text-primary-foreground' : 'rounded-bl-sm bg-secondary',
                )}
              >
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={cn('mt-1 text-[10px]', mine ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
                  {format(new Date(m.createdAt), 'p')}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="flex items-center gap-2 border-t p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message…"
          className="h-10 flex-1 rounded-full border border-input bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button type="submit" size="icon" className="rounded-full" disabled={sending || !text.trim()}>
          {sending ? <Spinner /> : <Send className="size-4" />}
        </Button>
      </form>
    </div>
  );
}

import type { NextRequest } from 'next/server';
import { getSessionClaims } from '@/lib/auth/session';
import { realtimeBus, type RealtimePayload } from '@/lib/adapters/realtime';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** SSE channel for the dev realtime provider. Authorizes per-channel. */
export async function GET(req: NextRequest) {
  const session = await getSessionClaims();
  if (!session) return new Response('Unauthorized', { status: 401 });

  const channel = req.nextUrl.searchParams.get('channel') ?? '';
  if (channel.startsWith('user:')) {
    if (channel !== `user:${session.sub}`) return new Response('Forbidden', { status: 403 });
  } else if (channel.startsWith('conversation:')) {
    const conv = await db.conversation.findUnique({
      where: { id: channel.slice('conversation:'.length) },
      select: { participantAId: true, participantBId: true },
    });
    if (!conv || (conv.participantAId !== session.sub && conv.participantBId !== session.sub)) {
      return new Response('Forbidden', { status: 403 });
    }
  } else {
    return new Response('Invalid channel', { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const enqueue = (s: string) => {
        try {
          controller.enqueue(encoder.encode(s));
        } catch {
          /* closed */
        }
      };
      const onEvent = (payload: RealtimePayload) => enqueue(`data: ${JSON.stringify(payload)}\n\n`);
      realtimeBus.on(channel, onEvent);
      const ping = setInterval(() => enqueue(`: ping\n\n`), 25_000);
      const cleanup = () => {
        clearInterval(ping);
        realtimeBus.off(channel, onEvent);
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      req.signal.addEventListener('abort', cleanup);
      enqueue(`: connected\n\n`);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}

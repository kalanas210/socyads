/**
 * Persist a notification and fan it out over realtime (best-effort).
 */
import { db } from '@/lib/db';
import { getRealtimeProvider } from '@/lib/adapters/realtime';
import { NotificationKind, type Prisma } from '@prisma/client';

type Db = typeof db | Prisma.TransactionClient;

export async function notify(
  client: Db,
  userId: string,
  kind: NotificationKind,
  title: string,
  body: string,
  href?: string,
): Promise<void> {
  await client.notification.create({ data: { userId, kind, title, body, href } });
  try {
    await getRealtimeProvider().publish(`user:${userId}`, 'notification', { kind, title, body, href });
  } catch {
    // realtime is best-effort; the persisted notification is the source of truth
  }
}

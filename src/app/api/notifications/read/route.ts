import { withAuth, ok } from '@/server/api';
import { db } from '@/lib/db';

export const POST = withAuth(async (_req, session) => {
  await db.notification.updateMany({
    where: { userId: session.sub, readAt: null },
    data: { readAt: new Date() },
  });
  return ok({ success: true });
});

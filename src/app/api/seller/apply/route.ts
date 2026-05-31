import { withAuth, ok, parseBody } from '@/server/api';
import { db } from '@/lib/db';
import { applicationSchema } from '@/lib/validation/seller';
import { submitApplication } from '@/lib/services/seller-service';
import { createSession } from '@/lib/auth/session';

export const POST = withAuth(async (req, session) => {
  const input = await parseBody(req, applicationSchema);
  const updated = await submitApplication(session.sub, input);
  // Role may have changed buyer→seller; refresh the session cookie.
  const user = await db.user.findUnique({ where: { id: updated.id } });
  if (user) await createSession(user);
  return ok({ applicationStatus: 'PENDING', role: user?.role });
});

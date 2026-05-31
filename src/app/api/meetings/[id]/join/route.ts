import { withAuth, ok } from '@/server/api';
import { joinMeeting } from '@/lib/services/meeting-service';

export const POST = withAuth(async (_req, session, ctx) => {
  const { id } = await ctx.params;
  return ok(await joinMeeting(session.sub, id, session.name));
});

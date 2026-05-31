import { withAuth, ok, parseBody } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { sendMessageSchema } from '@/lib/validation/message';
import { getConversationForUser, sendMessage } from '@/lib/services/conversation-service';

export const GET = withAuth(async (_req, session, ctx) => {
  const { id } = await ctx.params;
  return ok(await getConversationForUser(session.sub, id));
});

export const POST = withAuth(async (req, session, ctx) => {
  const { id } = await ctx.params;
  rateLimitOrThrow(`msg:${session.sub}`, 60, 60_000);
  const { body } = await parseBody(req, sendMessageSchema);
  return ok(await sendMessage(session.sub, id, body), 201);
});

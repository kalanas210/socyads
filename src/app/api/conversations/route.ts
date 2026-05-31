import { withAuth, ok, parseBody } from '@/server/api';
import { startConversationSchema } from '@/lib/validation/message';
import { listConversations, startConversation } from '@/lib/services/conversation-service';

export const GET = withAuth(async (_req, session) => ok(await listConversations(session.sub)));

export const POST = withAuth(async (req, session) => {
  const { participantId } = await parseBody(req, startConversationSchema);
  const conv = await startConversation(session.sub, participantId);
  return ok({ conversationId: conv.id }, 201);
});

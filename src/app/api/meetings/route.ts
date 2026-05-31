import { withAuth, ok, parseBody } from '@/server/api';
import { scheduleMeetingSchema } from '@/lib/validation/meeting';
import { scheduleMeeting } from '@/lib/services/meeting-service';

export const POST = withAuth(async (req, session) => {
  const input = await parseBody(req, scheduleMeetingSchema);
  const meeting = await scheduleMeeting(session.sub, input);
  return ok({ id: meeting.id, roomId: meeting.roomId, joinUrl: meeting.joinUrl }, 201);
});

import { z } from 'zod';
import { withAuth, ok, parseBody } from '@/server/api';
import { toggleFavorite } from '@/lib/services/favorite-service';

export const POST = withAuth(async (req, session) => {
  const { gigId } = await parseBody(req, z.object({ gigId: z.string().min(1) }));
  return ok(await toggleFavorite(session.sub, gigId));
});

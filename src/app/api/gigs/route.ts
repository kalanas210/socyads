import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { rateLimitOrThrow } from '@/server/rate-limit';
import { createGigSchema } from '@/lib/validation/gig';
import { createGig } from '@/lib/services/gig-service';

export const POST = withRole(Role.SELLER, async (req, session) => {
  rateLimitOrThrow(`gig:${session.sub}`, 20, 60_000);
  const { submit, ...input } = await parseBody(req, createGigSchema);
  const gig = await createGig(session.sub, { ...input, videoUrl: input.videoUrl || undefined }, submit);
  return ok({ id: gig.id, slug: gig.slug, status: gig.status }, 201);
});

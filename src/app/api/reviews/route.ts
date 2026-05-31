import type { NextRequest } from 'next/server';
import { route, withAuth, ok, parseBody } from '@/server/api';
import { createReviewSchema } from '@/lib/validation/review';
import { createReview, listReviews } from '@/lib/services/review-service';

export const POST = withAuth(async (req, session) => {
  const { orderId, rating, comment } = await parseBody(req, createReviewSchema);
  return ok(await createReview(session.sub, orderId, rating, comment), 201);
});

export const GET = route(async (req: NextRequest) => {
  const gigId = req.nextUrl.searchParams.get('gigId') ?? undefined;
  const creatorId = req.nextUrl.searchParams.get('creatorId') ?? undefined;
  return ok(await listReviews({ gigId, creatorId }));
});

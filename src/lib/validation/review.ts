import { z } from 'zod';

export const createReviewSchema = z.object({
  orderId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3, 'Add a short comment').max(2000),
});

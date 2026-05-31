import { z } from 'zod';

export const pointsPurchaseSchema = z.object({
  points: z.coerce.number().int().min(100, 'Minimum 100 points').max(1_000_000),
});

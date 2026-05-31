import { z } from 'zod';

export const createBoostSchema = z.object({
  gigId: z.string().min(1),
  days: z.coerce.number().int().min(1).max(30),
});

import { z } from 'zod';

export const matchSchema = z.object({
  query: z.string().trim().min(3, 'Describe your campaign').max(400),
});

export const powerFeatureSchema = z.object({
  feature: z.enum(['campaign-plan', 'brief', 'outreach']),
  prompt: z.string().trim().min(5).max(2000),
});

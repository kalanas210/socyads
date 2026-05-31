import { z } from 'zod';

export const reviewApplicationSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
  reason: z.string().trim().max(500).optional(),
});

export const moderateGigSchema = z.object({
  decision: z.enum(['APPROVE', 'DENY']),
  reason: z.string().trim().max(500).optional(),
});

export const setUserActiveSchema = z.object({ active: z.boolean() });

export const adjustPointsSchema = z.object({
  userId: z.string().min(1),
  delta: z.coerce.number().int().min(-1_000_000).max(1_000_000),
  memo: z.string().trim().min(1).max(200),
});

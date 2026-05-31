import { z } from 'zod';

export const scheduleMeetingSchema = z.object({
  otherUserId: z.string().min(1),
  scheduledAt: z.coerce.date(),
  durationMins: z.coerce.number().int().min(15).max(180).default(30),
  purpose: z.enum(['VERIFICATION', 'BRIEFING', 'GENERAL']).default('GENERAL'),
  socialAccountId: z.string().optional(),
});

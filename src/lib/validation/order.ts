import { z } from 'zod';

export const createOrderSchema = z.object({
  gigId: z.string().min(1),
  packageTier: z.enum(['BASIC', 'STANDARD', 'PREMIUM']),
});

export const requirementsSchema = z.object({
  requirements: z.string().trim().min(5, 'Add a bit more detail').max(4000),
});

export const deliverSchema = z.object({
  note: z.string().trim().max(2000).default(''),
  files: z.array(z.string()).max(20).default([]),
});

export const revisionSchema = z.object({
  message: z.string().trim().min(3).max(2000),
});

export const cancelSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const disputeSchema = z.object({
  reason: z.string().trim().min(5, 'Tell us what went wrong').max(1000),
});

export const resolveSchema = z.object({
  resolution: z.enum(['RELEASE', 'REFUND']),
});

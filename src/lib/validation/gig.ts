import { z } from 'zod';
import { PLATFORMS } from './common';

const packageSchema = z.object({
  tier: z.enum(['BASIC', 'STANDARD', 'PREMIUM']),
  title: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(300),
  priceCents: z.number().int().min(500, 'Min $5').max(5_000_000),
  deliveryDays: z.number().int().min(1).max(60),
  revisions: z.number().int().min(0).max(99),
  features: z.array(z.string().trim().max(80)).max(12).default([]),
});

export const createGigSchema = z.object({
  title: z.string().trim().min(10, 'Make the title descriptive').max(120),
  category: z.string().min(1),
  subcategory: z.string().trim().max(60).optional(),
  platform: z.enum(PLATFORMS),
  tags: z.array(z.string().trim().toLowerCase().max(30)).max(10).default([]),
  description: z.string().trim().min(40, 'Add more detail').max(5000),
  requirements: z.string().trim().min(10, 'Tell buyers what you need').max(2000),
  images: z.array(z.string()).max(5).default([]),
  videoUrl: z.union([z.string().url(), z.literal('')]).optional(),
  packages: z.array(packageSchema).length(3),
  submit: z.boolean().default(true),
});
export type CreateGigInputDto = z.infer<typeof createGigSchema>;

export const gigStatusActionSchema = z.object({
  action: z.enum(['SUBMIT', 'PAUSE', 'RESUME']),
});

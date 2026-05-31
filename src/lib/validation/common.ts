import { z } from 'zod';

export const idSchema = z.string().min(1);

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export type Pagination = z.infer<typeof paginationSchema>;

export const PLATFORMS = ['YOUTUBE', 'FACEBOOK', 'TIKTOK', 'INSTAGRAM'] as const;
export const platformSchema = z.enum(PLATFORMS);

export const CATEGORIES = [
  'Cricket',
  'Sports',
  'Gaming',
  'Lifestyle',
  'Tech',
  'Food',
  'Beauty',
  'Travel',
  'Education',
  'Comedy',
  'Music',
  'Fitness',
] as const;

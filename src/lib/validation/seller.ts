import { z } from 'zod';
import { PLATFORMS } from './common';

export const socialInputSchema = z.object({
  platform: z.enum(PLATFORMS),
  handle: z.string().trim().min(1).max(60),
  profileUrl: z.string().trim().url('Enter a valid URL'),
  claimedFollowers: z.coerce.number().int().min(0).max(1_000_000_000),
});

export const applicationSchema = z.object({
  professionalTitle: z.string().trim().min(4).max(80),
  bio: z.string().trim().min(20, 'Tell brands about yourself').max(2000),
  location: z.string().trim().min(2).max(100),
  skills: z.array(z.string().trim().max(40)).min(1, 'Add at least one skill').max(15),
  categories: z.array(z.string().trim()).min(1, 'Pick at least one category').max(6),
  socials: z.array(socialInputSchema).min(1, 'Add at least one social account').max(4),
  kycIdDocUrl: z.string().optional(),
  kycAddressProofUrl: z.string().optional(),
});

export const publicCheckSchema = z.object({ socialAccountId: z.string().min(1) });

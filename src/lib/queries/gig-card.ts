/**
 * Reusable Prisma selection + serializer for the gig card shown across the
 * landing page, explore, and creator profiles.
 */
import { Prisma, VerificationTier, type Platform } from '@prisma/client';
import { tierRank } from '@/lib/domain/verification';
import { strArray } from '@/lib/json';

export const gigCardSelect = {
  id: true,
  slug: true,
  title: true,
  category: true,
  platform: true,
  images: true,
  rating: true,
  reviewCount: true,
  orderCount: true,
  packages: { select: { tier: true, priceCents: true } },
  seller: {
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      sellerProfile: {
        select: { socialAccounts: { select: { platform: true, verificationTier: true } } },
      },
    },
  },
  boosts: { where: { status: 'ACTIVE' as const }, select: { id: true } },
} satisfies Prisma.GigSelect;

export type GigCardRow = Prisma.GigGetPayload<{ select: typeof gigCardSelect }>;

export interface GigCardData {
  id: string;
  slug: string;
  title: string;
  category: string;
  platform: Platform;
  image: string | null;
  rating: number;
  reviewCount: number;
  orderCount: number;
  sellerId: string;
  sellerName: string;
  sellerAvatar: string | null;
  fromPriceCents: number;
  tier: VerificationTier;
  promoted: boolean;
}

export function toGigCardData(gig: GigCardRow, opts?: { promoted?: boolean }): GigCardData {
  const fromPriceCents = gig.packages.length
    ? Math.min(...gig.packages.map((p) => p.priceCents))
    : 0;
  const accounts = gig.seller.sellerProfile?.socialAccounts ?? [];
  const match = accounts.find((a) => a.platform === gig.platform);
  const pool = match ? [match] : accounts;
  const tier = pool.reduce<VerificationTier>(
    (acc, a) => (tierRank(a.verificationTier) > tierRank(acc) ? a.verificationTier : acc),
    VerificationTier.SELF_REPORTED,
  );

  return {
    id: gig.id,
    slug: gig.slug,
    title: gig.title,
    category: gig.category,
    platform: gig.platform,
    image: strArray(gig.images)[0] ?? null,
    rating: gig.rating,
    reviewCount: gig.reviewCount,
    orderCount: gig.orderCount,
    sellerId: gig.seller.id,
    sellerName: gig.seller.name,
    sellerAvatar: gig.seller.avatarUrl,
    fromPriceCents,
    tier,
    promoted: opts?.promoted ?? gig.boosts.length > 0,
  };
}

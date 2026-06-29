/**
 * Gig read + write service. Listing is boost-aware: a capped set of promoted
 * slots appears first (page 1), the rest are organic. See DECISIONS D-036.
 */
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { slugify } from '@/lib/utils';
import { randomCode } from '@/lib/ids';
import { getAiProvider } from '@/lib/adapters/ai';
import { getVectorStore } from '@/lib/adapters/vector';
import { gigCardSelect, toGigCardData, type GigCardData } from '@/lib/queries/gig-card';
import { strArray } from '@/lib/json';
import { errors } from '@/server/errors';
import { GigStatus, Prisma, VerificationTier, type Platform, type PackageTier } from '@prisma/client';

export interface GigListParams {
  q?: string;
  category?: string;
  platform?: Platform;
  minPriceCents?: number;
  maxPriceCents?: number;
  tier?: VerificationTier;
  sort?: 'relevance' | 'rating' | 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  pageSize?: number;
}

export interface GigListResult {
  items: GigCardData[];
  total: number;
  page: number;
  pageSize: number;
}

function buildWhere(p: GigListParams): Prisma.GigWhereInput {
  const where: Prisma.GigWhereInput = { status: GigStatus.ACTIVE };
  if (p.category) where.category = p.category;
  if (p.platform) where.platform = p.platform;
  if (p.q) {
    // MySQL collations are case-insensitive, so `contains` needs no `mode`.
    // `tags` is a Json array column, queried with Prisma's `array_contains`.
    where.OR = [
      { title: { contains: p.q } },
      { description: { contains: p.q } },
      { tags: { array_contains: p.q.toLowerCase() } },
      { category: { contains: p.q } },
    ];
  }
  if (p.minPriceCents != null || p.maxPriceCents != null) {
    where.packages = {
      some: {
        priceCents: {
          ...(p.minPriceCents != null ? { gte: p.minPriceCents } : {}),
          ...(p.maxPriceCents != null ? { lte: p.maxPriceCents } : {}),
        },
      },
    };
  }
  if (p.tier) {
    where.seller = { sellerProfile: { socialAccounts: { some: { verificationTier: p.tier } } } };
  }
  return where;
}

function orderBy(sort: GigListParams['sort']): Prisma.GigOrderByWithRelationInput[] {
  switch (sort) {
    case 'rating':
      return [{ rating: 'desc' }, { reviewCount: 'desc' }];
    case 'newest':
      return [{ createdAt: 'desc' }];
    case 'price_asc':
    case 'price_desc':
      // price sorting handled after fetch (min package); fall back to popularity here
      return [{ orderCount: 'desc' }];
    default:
      return [{ orderCount: 'desc' }, { rating: 'desc' }];
  }
}

export async function listGigs(p: GigListParams): Promise<GigListResult> {
  const page = Math.max(1, p.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, p.pageSize ?? 12));
  const where = buildWhere(p);
  const now = new Date();

  // Promoted slots (page 1 only), capped + clearly labeled.
  const promoted =
    page === 1
      ? await db.gig.findMany({
          where: {
            ...where,
            boosts: { some: { status: 'ACTIVE', startsAt: { lte: now }, endsAt: { gte: now } } },
          },
          orderBy: orderBy(p.sort),
          take: env.BOOST_PROMOTED_SLOTS,
          select: gigCardSelect,
        })
      : [];
  const promotedIds = promoted.map((g) => g.id);

  const organicTake = pageSize - (page === 1 ? promoted.length : 0);
  const organic = await db.gig.findMany({
    where: { ...where, id: { notIn: promotedIds } },
    orderBy: orderBy(p.sort),
    skip: (page - 1) * pageSize,
    take: Math.max(0, organicTake),
    select: gigCardSelect,
  });

  let items = [
    ...promoted.map((g) => toGigCardData(g, { promoted: true })),
    ...organic.map((g) => toGigCardData(g)),
  ];

  if (p.sort === 'price_asc') items = items.sort((a, b) => a.fromPriceCents - b.fromPriceCents);
  if (p.sort === 'price_desc') items = items.sort((a, b) => b.fromPriceCents - a.fromPriceCents);

  const total = await db.gig.count({ where });
  return { items, total, page, pageSize };
}

export async function getGigBySlug(slug: string) {
  const gig = await db.gig.findUnique({
    where: { slug },
    include: {
      packages: { orderBy: { priceCents: 'asc' } },
      seller: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          createdAt: true,
          sellerProfile: { include: { socialAccounts: true } },
        },
      },
      reviews: {
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: { author: { select: { name: true, avatarUrl: true } } },
      },
      boosts: { where: { status: 'ACTIVE' }, select: { id: true } },
    },
  });
  if (!gig) return null;
  return gig;
}

export async function getCreatorById(id: string) {
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      createdAt: true,
      sellerProfile: { include: { socialAccounts: { orderBy: { claimedFollowers: 'desc' } } } },
      gigs: {
        where: { status: GigStatus.ACTIVE },
        orderBy: [{ orderCount: 'desc' }],
        select: gigCardSelect,
      },
      reviewsReceived: {
        orderBy: { createdAt: 'desc' },
        take: 12,
        include: { author: { select: { name: true, avatarUrl: true } }, gig: { select: { title: true, slug: true } } },
      },
    },
  });
  if (!user || !user.sellerProfile) return null;
  return { ...user, gigCards: user.gigs.map((g) => toGigCardData(g)) };
}

export async function listCreators(category?: string) {
  const profiles = await db.sellerProfile.findMany({
    where: {
      applicationStatus: 'APPROVED',
      ...(category ? { categories: { array_contains: category } } : {}),
      user: { isActive: true },
    },
    orderBy: [{ rating: 'desc' }, { completedOrders: 'desc' }],
    take: 48,
    include: {
      user: { select: { id: true, name: true, avatarUrl: true } },
      socialAccounts: { orderBy: { claimedFollowers: 'desc' } },
    },
  });
  return profiles;
}

// ── Write side (used by the gig wizard) ──

export interface CreateGigInput {
  title: string;
  category: string;
  subcategory?: string;
  platform: Platform;
  tags: string[];
  description: string;
  requirements: string;
  images: string[];
  videoUrl?: string;
  packages: {
    tier: PackageTier;
    title: string;
    description: string;
    priceCents: number;
    deliveryDays: number;
    revisions: number;
    features: string[];
  }[];
}

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title);
  for (let i = 0; i < 5; i++) {
    const slug = i === 0 ? base : `${base}-${randomCode(4).toLowerCase()}`;
    const exists = await db.gig.findUnique({ where: { slug } });
    if (!exists) return slug.slice(0, 70);
  }
  return `${base}-${randomCode(6).toLowerCase()}`.slice(0, 70);
}

export async function createGig(sellerId: string, input: CreateGigInput, submit: boolean) {
  const profile = await db.sellerProfile.findUnique({ where: { userId: sellerId } });
  if (!profile || profile.applicationStatus !== 'APPROVED') {
    throw errors.forbidden('Your seller application must be approved before publishing gigs');
  }
  const slug = await uniqueSlug(input.title);
  const gig = await db.gig.create({
    data: {
      sellerId,
      title: input.title,
      slug,
      category: input.category,
      subcategory: input.subcategory,
      platform: input.platform,
      tags: input.tags,
      description: input.description,
      requirements: input.requirements,
      images: input.images,
      videoUrl: input.videoUrl,
      status: submit ? GigStatus.PENDING : GigStatus.DRAFT,
      packages: { create: input.packages },
    },
  });
  await indexGigEmbedding(gig.id);
  return gig;
}

/** (Re)compute and store the gig embedding for AI matching. */
export async function indexGigEmbedding(gigId: string): Promise<void> {
  const gig = await db.gig.findUnique({
    where: { id: gigId },
    select: { title: true, description: true, tags: true, category: true, platform: true },
  });
  if (!gig) return;
  const content = `${gig.title} ${gig.description} ${strArray(gig.tags).join(' ')} ${gig.category} ${gig.platform}`;
  const [vector] = await getAiProvider().embed([content]);
  if (vector) await getVectorStore().upsert(gigId, vector, env.AI_PROVIDER, content);
}

export async function listSellerGigs(sellerId: string) {
  return db.gig.findMany({
    where: { sellerId },
    orderBy: { createdAt: 'desc' },
    include: {
      packages: { select: { priceCents: true } },
      _count: { select: { orders: true } },
    },
  });
}

export async function setGigStatus(
  sellerId: string,
  gigId: string,
  action: 'SUBMIT' | 'PAUSE' | 'RESUME',
) {
  const gig = await db.gig.findUnique({ where: { id: gigId }, select: { sellerId: true, status: true } });
  if (!gig) throw errors.notFound('Gig not found');
  if (gig.sellerId !== sellerId) throw errors.forbidden('This is not your gig');

  const next: Record<typeof action, GigStatus> = {
    SUBMIT: GigStatus.PENDING,
    PAUSE: GigStatus.PAUSED,
    RESUME: GigStatus.ACTIVE,
  };
  // Guard sensible transitions.
  if (action === 'SUBMIT' && gig.status !== GigStatus.DRAFT && gig.status !== GigStatus.DENIED) {
    throw errors.badRequest('Only draft or denied gigs can be submitted');
  }
  if (action === 'PAUSE' && gig.status !== GigStatus.ACTIVE) {
    throw errors.badRequest('Only active gigs can be paused');
  }
  if (action === 'RESUME' && gig.status !== GigStatus.PAUSED) {
    throw errors.badRequest('Only paused gigs can be resumed');
  }
  return db.gig.update({ where: { id: gigId }, data: { status: next[action] } });
}

import { db } from '@/lib/db';
import { gigCardSelect, toGigCardData } from '@/lib/queries/gig-card';
import { errors } from '@/server/errors';
import { GigStatus } from '@prisma/client';

export async function toggleFavorite(userId: string, gigId: string) {
  const gig = await db.gig.findUnique({ where: { id: gigId }, select: { id: true } });
  if (!gig) throw errors.notFound('Gig not found');
  const existing = await db.favorite.findUnique({ where: { userId_gigId: { userId, gigId } } });
  if (existing) {
    await db.favorite.delete({ where: { id: existing.id } });
    return { favorited: false };
  }
  await db.favorite.create({ data: { userId, gigId } });
  return { favorited: true };
}

export async function isFavorited(userId: string, gigId: string): Promise<boolean> {
  return !!(await db.favorite.findUnique({ where: { userId_gigId: { userId, gigId } } }));
}

export async function listFavorites(userId: string) {
  const favs = await db.favorite.findMany({
    where: { userId, gig: { status: GigStatus.ACTIVE } },
    orderBy: { createdAt: 'desc' },
    include: { gig: { select: gigCardSelect } },
  });
  return favs.map((f) => toGigCardData(f.gig));
}

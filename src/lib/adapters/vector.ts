/**
 * Vector store behind an adapter (see DECISIONS D-022). The AI-matching pipeline
 * is identical for both backends: embed query → VectorStore.search(top-K) → LLM
 * re-rank/explain. It never dumps all gigs into a prompt.
 *
 * - MemoryVectorStore (dev default): embeddings in GigEmbedding.vector (Float[]),
 *   cosine similarity computed in app via domain/vector.
 * - PgVectorStore (prod, VECTOR_BACKEND=pgvector): ANN search in Postgres using
 *   the pgvector `<=>` operator. Requires the extension + a `vector` column
 *   (added by a raw migration documented in README).
 */
import { env } from '@/lib/env';
import { db } from '@/lib/db';
import { GigStatus } from '@prisma/client';
import { topK } from '@/lib/domain/vector';

export interface VectorSearchResult {
  gigId: string;
  score: number;
}

export interface VectorStore {
  readonly name: string;
  upsert(gigId: string, vector: number[], model: string, content: string): Promise<void>;
  search(query: number[], k: number, activeOnly?: boolean): Promise<VectorSearchResult[]>;
  remove(gigId: string): Promise<void>;
}

class MemoryVectorStore implements VectorStore {
  readonly name = 'memory';

  async upsert(gigId: string, vector: number[], model: string, content: string): Promise<void> {
    await db.gigEmbedding.upsert({
      where: { gigId },
      create: { gigId, vector, model, content },
      update: { vector, model, content },
    });
  }

  async search(query: number[], k: number, activeOnly = true): Promise<VectorSearchResult[]> {
    const rows = await db.gigEmbedding.findMany({
      where: activeOnly ? { gig: { status: GigStatus.ACTIVE } } : {},
      select: { gigId: true, vector: true },
    });
    return topK(
      query,
      rows.map((r) => ({ id: r.gigId, vector: r.vector })),
      k,
    ).map((s) => ({ gigId: s.id, score: s.score }));
  }

  async remove(gigId: string): Promise<void> {
    await db.gigEmbedding.deleteMany({ where: { gigId } });
  }
}

class PgVectorStore implements VectorStore {
  readonly name = 'pgvector';

  async upsert(gigId: string, vector: number[], model: string, content: string): Promise<void> {
    // Keep the portable Float[] in sync for fallback/debugging.
    await db.gigEmbedding.upsert({
      where: { gigId },
      create: { gigId, vector, model, content },
      update: { vector, model, content },
    });
    // Maintain the pgvector column (requires the migration in README).
    const literal = `[${vector.join(',')}]`;
    await db.$executeRawUnsafe(
      `UPDATE "GigEmbedding" SET "embedding" = $1::vector WHERE "gigId" = $2`,
      literal,
      gigId,
    );
  }

  async search(query: number[], k: number, activeOnly = true): Promise<VectorSearchResult[]> {
    const literal = `[${query.join(',')}]`;
    const rows = await db.$queryRawUnsafe<{ gigId: string; score: number }[]>(
      `SELECT e."gigId", 1 - (e."embedding" <=> $1::vector) AS score
         FROM "GigEmbedding" e
         JOIN "Gig" g ON g.id = e."gigId"
        ${activeOnly ? `WHERE g."status" = 'ACTIVE'` : ''}
        ORDER BY e."embedding" <=> $1::vector
        LIMIT $2`,
      literal,
      k,
    );
    return rows.map((r) => ({ gigId: r.gigId, score: Number(r.score) }));
  }

  async remove(gigId: string): Promise<void> {
    await db.gigEmbedding.deleteMany({ where: { gigId } });
  }
}

let cached: VectorStore | undefined;
export function getVectorStore(): VectorStore {
  if (cached) return cached;
  cached = env.VECTOR_BACKEND === 'pgvector' ? new PgVectorStore() : new MemoryVectorStore();
  return cached;
}

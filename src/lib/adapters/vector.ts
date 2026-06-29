/**
 * Vector store behind an adapter. The AI-matching pipeline is: embed query →
 * VectorStore.search(top-K) → LLM re-rank/explain. It never dumps all gigs into
 * a prompt.
 *
 * Embeddings live in `GigEmbedding.vector` (Json), and cosine similarity is
 * computed in-app via `domain/vector`. MySQL has no pgvector, so this is the
 * only backend; the `VECTOR_BACKEND` env var is retained for forward
 * compatibility but currently always resolves to `memory`.
 */
import { db } from '@/lib/db';
import { GigStatus } from '@prisma/client';
import { topK } from '@/lib/domain/vector';
import { numArray } from '@/lib/json';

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
      rows.map((r) => ({ id: r.gigId, vector: numArray(r.vector) })),
      k,
    ).map((s) => ({ gigId: s.id, score: s.score }));
  }

  async remove(gigId: string): Promise<void> {
    await db.gigEmbedding.deleteMany({ where: { gigId } });
  }
}

let cached: VectorStore | undefined;
export function getVectorStore(): VectorStore {
  if (cached) return cached;
  cached = new MemoryVectorStore();
  return cached;
}

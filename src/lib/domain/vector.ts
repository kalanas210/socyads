/**
 * Vector math for AI gig matching (pure). Used by the in-app `MemoryVectorStore`
 * and to re-rank candidates regardless of backend. In production with
 * `VECTOR_BACKEND=pgvector`, the top-K search runs in Postgres instead, but the
 * cosine definition here is the reference.
 */

export function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] as number) * (b[i] as number);
  return s;
}

export function magnitude(a: number[]): number {
  return Math.sqrt(dot(a, a));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`Vector dimension mismatch: ${a.length} vs ${b.length}`);
  }
  const magA = magnitude(a);
  const magB = magnitude(b);
  if (magA === 0 || magB === 0) return 0;
  return dot(a, b) / (magA * magB);
}

export interface ScoredItem {
  id: string;
  score: number;
}

/** Cosine top-K over a candidate set, highest score first. */
export function topK(
  query: number[],
  items: { id: string; vector: number[] }[],
  k: number,
): ScoredItem[] {
  return items
    .map((it) => ({ id: it.id, score: cosineSimilarity(query, it.vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(0, k));
}

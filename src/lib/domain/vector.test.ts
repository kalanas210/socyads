import { describe, it, expect } from 'vitest';
import { cosineSimilarity, topK } from './vector';

describe('cosineSimilarity', () => {
  it('is 1 for identical direction', () => {
    expect(cosineSimilarity([1, 2, 3], [2, 4, 6])).toBeCloseTo(1);
  });
  it('is 0 for orthogonal vectors', () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
  });
  it('is -1 for opposite vectors', () => {
    expect(cosineSimilarity([1, 1], [-1, -1])).toBeCloseTo(-1);
  });
  it('returns 0 for a zero vector', () => {
    expect(cosineSimilarity([0, 0], [1, 1])).toBe(0);
  });
  it('throws on dimension mismatch', () => {
    expect(() => cosineSimilarity([1, 2], [1, 2, 3])).toThrow(/mismatch/);
  });
});

describe('topK', () => {
  const items = [
    { id: 'cricket', vector: [1, 0, 0] },
    { id: 'cooking', vector: [0, 1, 0] },
    { id: 'sports', vector: [0.9, 0.1, 0] },
  ];
  it('ranks by similarity and limits to k', () => {
    const res = topK([1, 0, 0], items, 2);
    expect(res).toHaveLength(2);
    expect(res[0]?.id).toBe('cricket');
    expect(res[1]?.id).toBe('sports');
  });
});

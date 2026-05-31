import { describe, it, expect } from 'vitest';
import { generateOrderNumber, ORDER_NUMBER_RE } from './order-number';

describe('generateOrderNumber', () => {
  it('formats as CH-YYYYMMDD-XXXXXX', () => {
    const n = generateOrderNumber(new Date('2026-05-31T00:00:00Z'), () => 0);
    expect(n).toMatch(ORDER_NUMBER_RE);
    expect(n.startsWith('CH-20260531-')).toBe(true);
  });

  it('is deterministic for a fixed RNG', () => {
    const rng = () => 0.5;
    expect(generateOrderNumber(new Date('2026-01-02T00:00:00Z'), rng)).toBe(
      generateOrderNumber(new Date('2026-01-02T00:00:00Z'), rng),
    );
  });

  it('varies with the RNG', () => {
    let i = 0;
    const seq = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
    const a = generateOrderNumber(new Date('2026-01-02T00:00:00Z'), () => seq[i++ % seq.length]!);
    i = 0;
    const rev = [...seq].reverse();
    const b = generateOrderNumber(new Date('2026-01-02T00:00:00Z'), () => rev[i++ % rev.length]!);
    expect(a).not.toBe(b);
  });
});

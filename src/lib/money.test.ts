import { describe, it, expect } from 'vitest';
import {
  money,
  addMoney,
  subMoney,
  formatMoney,
  splitCommission,
  pointsForPurchase,
  centsForPoints,
  MoneyError,
} from './money';

describe('money()', () => {
  it('rejects non-integer cents', () => {
    expect(() => money(10.5)).toThrow(MoneyError);
  });
  it('defaults to USD', () => {
    expect(money(100).currency).toBe('USD');
  });
});

describe('add/sub', () => {
  it('adds same currency', () => {
    expect(addMoney(money(150), money(250)).cents).toBe(400);
  });
  it('throws on currency mismatch', () => {
    expect(() => addMoney(money(1, 'USD'), money(1, 'LKR'))).toThrow(/mismatch/i);
    expect(() => subMoney(money(1, 'USD'), money(1, 'LKR'))).toThrow(MoneyError);
  });
});

describe('formatMoney', () => {
  it('formats USD minor units', () => {
    expect(formatMoney(1999, 'USD')).toBe('$19.99');
    expect(formatMoney(money(500, 'USD'))).toBe('$5.00');
  });
});

describe('splitCommission', () => {
  it('computes 15% commission', () => {
    const s = splitCommission(10_000, 1500);
    expect(s.commissionCents).toBe(1500);
    expect(s.netCents).toBe(8500);
  });

  it('rounds commission to nearest cent', () => {
    // 999 * 1500 / 10000 = 149.85 -> 150
    const s = splitCommission(999, 1500);
    expect(s.commissionCents).toBe(150);
    expect(s.netCents).toBe(849);
  });

  it('always preserves the invariant commission + net === gross', () => {
    for (let gross = 0; gross <= 5000; gross += 7) {
      for (const bps of [0, 250, 1500, 2000, 3333, 10_000]) {
        const s = splitCommission(gross, bps);
        expect(s.commissionCents + s.netCents).toBe(gross);
        expect(s.commissionCents).toBeGreaterThanOrEqual(0);
        expect(s.netCents).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('0 bps => no commission, 10000 bps => all commission', () => {
    expect(splitCommission(1234, 0).commissionCents).toBe(0);
    expect(splitCommission(1234, 10_000).netCents).toBe(0);
  });

  it('rejects invalid inputs', () => {
    expect(() => splitCommission(-1, 1500)).toThrow(MoneyError);
    expect(() => splitCommission(100, 10_001)).toThrow(MoneyError);
    expect(() => splitCommission(10.5, 1500)).toThrow(MoneyError);
  });
});

describe('points conversion', () => {
  it('1 USD => 100 points at default rate', () => {
    expect(pointsForPurchase(100, 100)).toBe(100);
    expect(pointsForPurchase(2500, 100)).toBe(2500);
  });
  it('centsForPoints is a ceiling inverse', () => {
    expect(centsForPoints(100, 100)).toBe(100);
    expect(centsForPoints(150, 100)).toBe(150);
  });
});

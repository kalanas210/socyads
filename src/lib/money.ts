/**
 * Money math. All amounts are integer minor units (cents). Never floats.
 * Commission uses integer basis points (bps): 1500 bps = 15.00%.
 *
 * Pure module - safe to unit test in isolation.
 */

export type Currency = string; // ISO 4217, e.g. 'USD', 'LKR'

export interface Money {
  cents: number;
  currency: Currency;
}

export class MoneyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MoneyError';
  }
}

export function money(cents: number, currency: Currency = 'USD'): Money {
  if (!Number.isInteger(cents)) {
    throw new MoneyError(`Money requires integer cents, received ${cents}`);
  }
  return { cents, currency };
}

function assertSameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new MoneyError(`Currency mismatch: ${a.currency} vs ${b.currency}`);
  }
}

export function addMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.cents + b.cents, a.currency);
}

export function subMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.cents - b.cents, a.currency);
}

export function isPositive(m: Money): boolean {
  return m.cents > 0;
}

/** Format minor units for display, e.g. (1999, 'USD') -> "$19.99". */
export function formatMoney(
  centsOrMoney: number | Money,
  currency: Currency = 'USD',
  locale = 'en-US',
): string {
  const cents = typeof centsOrMoney === 'number' ? centsOrMoney : centsOrMoney.cents;
  const code = typeof centsOrMoney === 'number' ? currency : centsOrMoney.currency;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

export interface CommissionSplit {
  /** Total the buyer pays. */
  grossCents: number;
  /** Platform's cut. */
  commissionCents: number;
  /** Seller's earnings (gross − commission). */
  netCents: number;
  bps: number;
}

/**
 * Split a gross amount into platform commission and seller net using basis points.
 * Commission is rounded to the nearest cent; net is the remainder so that
 * `commission + net === gross` exactly, with no rounding leak.
 */
export function splitCommission(grossCents: number, bps: number): CommissionSplit {
  if (!Number.isInteger(grossCents) || grossCents < 0) {
    throw new MoneyError(`Gross must be a non-negative integer, got ${grossCents}`);
  }
  if (!Number.isInteger(bps) || bps < 0 || bps > 10_000) {
    throw new MoneyError(`bps must be an integer in [0, 10000], got ${bps}`);
  }
  const commissionCents = Math.round((grossCents * bps) / 10_000);
  const netCents = grossCents - commissionCents;
  return { grossCents, commissionCents, netCents, bps };
}

/** Points granted for a money purchase. */
export function pointsForPurchase(grossCents: number, pointsPerUsd: number): number {
  if (!Number.isInteger(grossCents) || grossCents < 0) {
    throw new MoneyError(`Gross must be a non-negative integer, got ${grossCents}`);
  }
  return Math.round((grossCents * pointsPerUsd) / 100);
}

/** Minor units required to buy a given number of points (inverse of pointsForPurchase). */
export function centsForPoints(points: number, pointsPerUsd: number): number {
  if (pointsPerUsd <= 0) throw new MoneyError('pointsPerUsd must be positive');
  return Math.ceil((points * 100) / pointsPerUsd);
}

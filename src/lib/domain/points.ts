/**
 * Points ledger rules. Closed-loop, spend-only virtual currency — a balance can
 * never go negative and there is no reason code that converts points back to
 * money (no cash-out). Pure module.
 */
import { PointsReason } from '@prisma/client';

export class InsufficientPointsError extends Error {
  constructor(
    public readonly balance: number,
    public readonly attempted: number,
  ) {
    super(`Insufficient points: balance ${balance}, attempted to spend ${attempted}`);
    this.name = 'InsufficientPointsError';
  }
}

export interface PointsResult {
  balanceAfter: number;
  delta: number;
}

/** Reasons that add points (earn) vs. remove them (spend). Documents intent + guards sign. */
export const EARN_REASONS: PointsReason[] = [
  PointsReason.PURCHASE,
  PointsReason.REFERRAL_REWARD,
  PointsReason.SIGNUP_BONUS,
];
export const SPEND_REASONS: PointsReason[] = [PointsReason.AI_USAGE, PointsReason.BOOST_SPEND];

/** Apply a signed delta to a balance. Throws if it would go negative. */
export function applyPoints(balance: number, delta: number): PointsResult {
  if (!Number.isInteger(balance) || !Number.isInteger(delta)) {
    throw new Error('Points balance and delta must be integers');
  }
  const balanceAfter = balance + delta;
  if (balanceAfter < 0) {
    throw new InsufficientPointsError(balance, -delta);
  }
  return { balanceAfter, delta };
}

export function canSpend(balance: number, cost: number): boolean {
  return Number.isInteger(cost) && cost >= 0 && balance - cost >= 0;
}

/**
 * Recompute a running balance from an append-only ledger and verify each
 * recorded `balanceAfter` matches — catches tampering or out-of-order writes.
 */
export function replayLedger(entries: { delta: number; balanceAfter: number }[]): number {
  let balance = 0;
  for (const [i, e] of entries.entries()) {
    balance += e.delta;
    if (balance < 0) {
      throw new InsufficientPointsError(balance - e.delta, -e.delta);
    }
    if (e.balanceAfter !== balance) {
      throw new Error(
        `Ledger inconsistency at index ${i}: computed ${balance}, recorded ${e.balanceAfter}`,
      );
    }
  }
  return balance;
}

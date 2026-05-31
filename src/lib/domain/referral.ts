/**
 * Referral reward rules (pure). Anti-fraud: the referrer's reward is granted
 * ONLY after the referred user completes their first transaction (a COMPLETED
 * order), and exactly once. See DECISIONS D-032.
 */
import { ReferralStatus } from '@prisma/client';

export interface ReferralEvalInput {
  status: ReferralStatus;
  referredCompletedOrders: number;
}

export interface ReferralEvalResult {
  nextStatus: ReferralStatus;
  grantReward: boolean;
}

export function evaluateReferralReward(
  input: ReferralEvalInput,
  minCompletedOrders = 1,
): ReferralEvalResult {
  // Already paid out — never grant again (idempotent).
  if (input.status === ReferralStatus.REWARDED) {
    return { nextStatus: ReferralStatus.REWARDED, grantReward: false };
  }
  if (input.referredCompletedOrders >= minCompletedOrders) {
    return { nextStatus: ReferralStatus.REWARDED, grantReward: true };
  }
  return { nextStatus: ReferralStatus.PENDING, grantReward: false };
}

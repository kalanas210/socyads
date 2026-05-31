import { describe, it, expect } from 'vitest';
import { ReferralStatus } from '@prisma/client';
import { evaluateReferralReward } from './referral';

describe('evaluateReferralReward', () => {
  it('does not grant before the first completed transaction', () => {
    const r = evaluateReferralReward({ status: ReferralStatus.PENDING, referredCompletedOrders: 0 });
    expect(r.grantReward).toBe(false);
    expect(r.nextStatus).toBe(ReferralStatus.PENDING);
  });

  it('grants on the first completed transaction', () => {
    const r = evaluateReferralReward({ status: ReferralStatus.PENDING, referredCompletedOrders: 1 });
    expect(r.grantReward).toBe(true);
    expect(r.nextStatus).toBe(ReferralStatus.REWARDED);
  });

  it('is idempotent once rewarded', () => {
    const r = evaluateReferralReward({
      status: ReferralStatus.REWARDED,
      referredCompletedOrders: 5,
    });
    expect(r.grantReward).toBe(false);
  });
});

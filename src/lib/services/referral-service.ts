import { db } from '@/lib/db';
import { ReferralStatus } from '@prisma/client';

export async function getReferralData(userId: string) {
  const [user, referrals] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { referralCode: true } }),
    db.referral.findMany({
      where: { referrerId: userId },
      orderBy: { createdAt: 'desc' },
      include: { referred: { select: { name: true, avatarUrl: true } } },
    }),
  ]);
  const rewarded = referrals.filter((r) => r.status === ReferralStatus.REWARDED);
  return {
    code: user?.referralCode ?? '',
    referrals,
    rewardedCount: rewarded.length,
    pendingCount: referrals.length - rewarded.length,
    totalEarned: rewarded.reduce((s, r) => s + r.rewardPoints, 0),
  };
}

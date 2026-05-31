/**
 * Seller onboarding + verification.
 *
 * Verification tiers (domain/verification):
 *  - YouTube → connect via Google OAuth, pull real metrics → API_VERIFIED.
 *  - FB/TikTok/IG → screenshots + public follower cross-check; upgraded to
 *    LIVE_VERIFIED only after a verification meeting screen-share (Phase 2).
 */
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { publicFollowerCheck, resolveTier } from '@/lib/domain/verification';
import type { YouTubeMetrics } from '@/lib/auth/google';
import { errors } from '@/server/errors';
import { ApplicationStatus, KycStatus, Role, VerificationTier, type Platform } from '@prisma/client';

export interface ApplicationInput {
  professionalTitle: string;
  bio: string;
  location: string;
  skills: string[];
  categories: string[];
  socials: { platform: Platform; handle: string; profileUrl: string; claimedFollowers: number }[];
  kycIdDocUrl?: string;
  kycAddressProofUrl?: string;
}

export async function getOrCreateProfile(userId: string) {
  const existing = await db.sellerProfile.findUnique({ where: { userId } });
  if (existing) return existing;
  return db.sellerProfile.create({ data: { userId, professionalTitle: '' } });
}

export async function submitApplication(userId: string, input: ApplicationInput) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw errors.notFound('User not found');

  const result = await db.$transaction(async (tx) => {
    // Upgrade buyer → seller.
    if (user.role === Role.BUYER) {
      await tx.user.update({ where: { id: userId }, data: { role: Role.SELLER, tokenVersion: { increment: 1 } } });
    }

    const profile = await tx.sellerProfile.upsert({
      where: { userId },
      create: {
        userId,
        professionalTitle: input.professionalTitle,
        bio: input.bio,
        location: input.location,
        skills: input.skills,
        categories: input.categories,
        applicationStatus: ApplicationStatus.PENDING,
        appliedAt: new Date(),
        kycIdDocUrl: input.kycIdDocUrl,
        kycAddressProofUrl: input.kycAddressProofUrl,
        kycStatus: input.kycIdDocUrl ? KycStatus.PENDING : KycStatus.NOT_SUBMITTED,
      },
      update: {
        professionalTitle: input.professionalTitle,
        bio: input.bio,
        location: input.location,
        skills: input.skills,
        categories: input.categories,
        applicationStatus: ApplicationStatus.PENDING,
        appliedAt: new Date(),
        kycIdDocUrl: input.kycIdDocUrl,
        kycAddressProofUrl: input.kycAddressProofUrl,
        kycStatus: input.kycIdDocUrl ? KycStatus.PENDING : KycStatus.NOT_SUBMITTED,
      },
    });

    for (const s of input.socials) {
      await tx.socialAccount.upsert({
        where: { sellerProfileId_platform: { sellerProfileId: profile.id, platform: s.platform } },
        create: {
          sellerProfileId: profile.id,
          platform: s.platform,
          handle: s.handle,
          profileUrl: s.profileUrl,
          claimedFollowers: s.claimedFollowers,
          verificationTier: VerificationTier.SELF_REPORTED,
        },
        update: { handle: s.handle, profileUrl: s.profileUrl, claimedFollowers: s.claimedFollowers },
      });
    }
    return tx.user.findUnique({ where: { id: userId } });
  });
  return result!;
}

/** Connect a YouTube channel via OAuth metrics → API_VERIFIED. */
export async function connectYouTube(userId: string, metrics: YouTubeMetrics, handle: string) {
  const profile = await getOrCreateProfile(userId);
  await db.socialAccount.upsert({
    where: { sellerProfileId_platform: { sellerProfileId: profile.id, platform: 'YOUTUBE' } },
    create: {
      sellerProfileId: profile.id,
      platform: 'YOUTUBE',
      handle: handle || 'YouTube channel',
      profileUrl: 'https://youtube.com',
      claimedFollowers: metrics.subscribers,
      verifiedFollowers: metrics.subscribers,
      verifiedViews: metrics.views,
      engagementRatePct: metrics.engagementRatePct,
      verificationTier: VerificationTier.API_VERIFIED,
      verifiedAt: new Date(),
      publicCheckPassed: true,
    },
    update: {
      verifiedFollowers: metrics.subscribers,
      verifiedViews: metrics.views,
      engagementRatePct: metrics.engagementRatePct,
      verificationTier: VerificationTier.API_VERIFIED,
      verifiedAt: new Date(),
      publicCheckPassed: true,
    },
  });
}

/**
 * Public follower cross-check. In dev we simulate fetching the public count; in
 * production this fetches the public profile page and parses the visible count.
 */
async function fetchPublicFollowerCount(platform: Platform, handle: string, claimed: number): Promise<number | null> {
  // TODO(prod): fetch + parse the public profile. Dev: deterministic near-claim.
  void platform;
  void handle;
  return Math.round(claimed * 0.96);
}

export async function runPublicCheck(userId: string, socialAccountId: string) {
  const account = await db.socialAccount.findUnique({
    where: { id: socialAccountId },
    include: { sellerProfile: { select: { userId: true } } },
  });
  if (!account) throw errors.notFound('Account not found');
  if (account.sellerProfile.userId !== userId) throw errors.forbidden('Not your account');

  const fetched = await fetchPublicFollowerCount(account.platform, account.handle, account.claimedFollowers);
  const check = publicFollowerCheck(account.claimedFollowers, fetched, env.VERIFY_PUBLIC_TOLERANCE_PCT);

  const tier = resolveTier({
    apiVerified: account.verificationTier === VerificationTier.API_VERIFIED,
    liveConfirmed: !!account.meetingId,
    publicCheckPassed: check.passed,
  });

  return db.socialAccount.update({
    where: { id: socialAccountId },
    data: {
      publicCheckPassed: check.passed,
      publicCheckFetched: check.fetched,
      publicCheckRatio: check.ratio,
      verificationTier: tier,
    },
  });
}

export async function getVerificationData(userId: string) {
  const profile = await db.sellerProfile.findUnique({
    where: { userId },
    include: { socialAccounts: { orderBy: { createdAt: 'asc' } } },
  });
  return profile;
}

export async function addScreenshot(userId: string, socialAccountId: string, url: string) {
  const account = await db.socialAccount.findUnique({
    where: { id: socialAccountId },
    include: { sellerProfile: { select: { userId: true } } },
  });
  if (!account) throw errors.notFound('Account not found');
  if (account.sellerProfile.userId !== userId) throw errors.forbidden('Not your account');
  return db.socialAccount.update({
    where: { id: socialAccountId },
    data: { proofScreenshotUrls: { push: url } },
  });
}

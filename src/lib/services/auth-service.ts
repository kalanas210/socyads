/**
 * Authentication business logic. Sessions (cookies) are created by the route
 * handlers; this service owns user creation, credential checks, referral
 * linking, signup bonuses, and password resets.
 */
import { db } from '@/lib/db';
import { env } from '@/lib/env';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { randomCode, randomToken } from '@/lib/ids';
import { sha256Hex } from '@/lib/adapters/signing';
import { getEmailProvider } from '@/lib/adapters/email';
import { grantPoints } from './points-service';
import { notify } from './notification-service';
import { errors } from '@/server/errors';
import { NotificationKind, PointsReason, ReferralStatus, Role, type User } from '@prisma/client';
import type { GoogleProfile } from '@/lib/auth/google';
import type { RegisterInput } from '@/lib/validation/auth';

function avatarFor(name: string): string {
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundType=gradientLinear`;
}

async function uniqueReferralCode(): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const code = randomCode(8);
    const exists = await db.user.findUnique({ where: { referralCode: code } });
    if (!exists) return code;
  }
  return randomCode(12);
}

function ttlMs(ttl: string): number {
  const m = ttl.match(/^(\d+)([smhd])$/);
  if (!m) return 3_600_000;
  const n = Number(m[1]);
  const unit = m[2] as 's' | 'm' | 'h' | 'd';
  return n * { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[unit];
}

export async function registerUser(input: RegisterInput): Promise<User> {
  const existing = await db.user.findUnique({ where: { email: input.email } });
  if (existing) throw errors.conflict('An account with this email already exists');

  const passwordHash = await hashPassword(input.password);
  const referralCode = await uniqueReferralCode();
  const referrer = input.referralCode
    ? await db.user.findUnique({ where: { referralCode: input.referralCode.toUpperCase() } })
    : null;

  return db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        name: input.name,
        passwordHash,
        role: input.role === 'SELLER' ? Role.SELLER : Role.BUYER,
        referralCode,
        avatarUrl: avatarFor(input.name),
      },
    });

    await grantPoints(tx, user.id, env.SIGNUP_BONUS_POINTS, PointsReason.SIGNUP_BONUS, {
      memo: 'Welcome bonus',
    });

    if (user.role === Role.SELLER) {
      await tx.sellerProfile.create({
        data: { userId: user.id, professionalTitle: '', applicationStatus: 'DRAFT' },
      });
    }

    if (referrer && referrer.id !== user.id) {
      await tx.referral.create({
        data: {
          referrerId: referrer.id,
          referredUserId: user.id,
          status: ReferralStatus.PENDING,
          rewardPoints: env.REFERRAL_REWARD_POINTS,
        },
      });
      await notify(
        tx,
        referrer.id,
        NotificationKind.REFERRAL,
        'New referral signup 🎉',
        `${user.name} joined with your link. You'll earn ${env.REFERRAL_REWARD_POINTS} points once they complete their first order.`,
        '/referrals',
      );
    }

    return user;
  });
}

export async function loginUser(email: string, password: string): Promise<User> {
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) throw errors.unauthorized('Invalid email or password');
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) throw errors.unauthorized('Invalid email or password');
  if (!user.isActive) throw errors.forbidden('Your account has been deactivated');
  return user;
}

export async function googleUpsert(
  profile: GoogleProfile,
  intendedRole?: 'BUYER' | 'SELLER',
): Promise<User> {
  const found = await db.user.findFirst({
    where: { OR: [{ googleId: profile.googleId }, { email: profile.email }] },
  });
  if (found) {
    if (!found.googleId) {
      return db.user.update({
        where: { id: found.id },
        data: { googleId: profile.googleId, avatarUrl: found.avatarUrl ?? profile.avatarUrl },
      });
    }
    return found;
  }

  const referralCode = await uniqueReferralCode();
  return db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: profile.email,
        name: profile.name,
        googleId: profile.googleId,
        avatarUrl: profile.avatarUrl ?? avatarFor(profile.name),
        role: intendedRole === 'SELLER' ? Role.SELLER : Role.BUYER,
        referralCode,
        emailVerified: new Date(),
      },
    });
    await grantPoints(tx, user.id, env.SIGNUP_BONUS_POINTS, PointsReason.SIGNUP_BONUS, {
      memo: 'Welcome bonus',
    });
    if (user.role === Role.SELLER) {
      await tx.sellerProfile.create({
        data: { userId: user.id, professionalTitle: '', applicationStatus: 'DRAFT' },
      });
    }
    return user;
  });
}

export async function bumpTokenVersion(userId: string): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
}

/** Returns the raw token for dev convenience (console email provider). */
export async function requestPasswordReset(email: string): Promise<string | null> {
  const user = await db.user.findUnique({ where: { email } });
  if (!user) return null; // don't reveal account existence
  const token = randomToken(32);
  await db.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256Hex(token),
      expiresAt: new Date(Date.now() + ttlMs(env.PASSWORD_RESET_TTL)),
    },
  });
  const link = `${env.APP_URL}/reset-password?token=${token}`;
  await getEmailProvider().send({
    to: email,
    subject: 'Reset your CreatorHub password',
    html: `<p>We received a request to reset your password.</p><p><a href="${link}">Reset password</a></p><p>This link expires in ${env.PASSWORD_RESET_TTL}.</p>`,
    text: `Reset your password: ${link}`,
  });
  return token;
}

export async function resetPassword(token: string, password: string): Promise<void> {
  const record = await db.passwordResetToken.findUnique({ where: { tokenHash: sha256Hex(token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw errors.badRequest('This reset link is invalid or has expired');
  }
  const passwordHash = await hashPassword(password);
  await db.$transaction([
    db.user.update({
      where: { id: record.userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    }),
    db.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
}

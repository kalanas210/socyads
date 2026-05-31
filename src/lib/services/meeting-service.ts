/**
 * Video meetings + scheduling. Uses the VideoProvider adapter (mock/LiveKit).
 * Completing a VERIFICATION meeting that targets a social account upgrades that
 * account to LIVE_VERIFIED (when the public cross-check has also passed) — see
 * domain/verification.resolveTier.
 */
import { db } from '@/lib/db';
import { getVideoProvider } from '@/lib/adapters/video';
import { resolveTier } from '@/lib/domain/verification';
import { notify } from './notification-service';
import { errors } from '@/server/errors';
import { MeetingPurpose, MeetingStatus, NotificationKind, VerificationTier } from '@prisma/client';

export interface ScheduleInput {
  otherUserId: string;
  scheduledAt: Date;
  durationMins: number;
  purpose: MeetingPurpose;
  socialAccountId?: string;
}

export async function getSchedulableContacts(userId: string) {
  const convs = await db.conversation.findMany({
    where: { OR: [{ participantAId: userId }, { participantBId: userId }] },
    include: {
      participantA: { select: { id: true, name: true, avatarUrl: true } },
      participantB: { select: { id: true, name: true, avatarUrl: true } },
    },
  });
  const map = new Map<string, { id: string; name: string; avatarUrl: string | null }>();
  for (const c of convs) {
    const other = c.participantAId === userId ? c.participantB : c.participantA;
    map.set(other.id, other);
  }
  return [...map.values()];
}

export async function scheduleMeeting(userId: string, input: ScheduleInput) {
  if (input.otherUserId === userId) throw errors.badRequest('Pick someone else to meet');
  const other = await db.user.findUnique({ where: { id: input.otherUserId }, select: { id: true } });
  if (!other) throw errors.notFound('User not found');

  const room = await getVideoProvider().createRoom({ name: `m-${userId.slice(-5)}-${Date.now()}` });

  const meeting = await db.meeting.create({
    data: {
      buyerId: userId,
      sellerId: input.otherUserId,
      scheduledAt: input.scheduledAt,
      durationMins: input.durationMins,
      purpose: input.purpose,
      roomId: room.roomId,
      joinUrl: room.joinUrl,
      socialAccountId: input.socialAccountId,
      status: MeetingStatus.SCHEDULED,
    },
  });
  await notify(
    db,
    input.otherUserId,
    NotificationKind.MEETING,
    'New meeting scheduled',
    `A ${input.purpose.toLowerCase()} meeting was scheduled with you.`,
    '/meetings',
  );
  return meeting;
}

export async function listMeetings(userId: string) {
  return db.meeting.findMany({
    where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
    orderBy: { scheduledAt: 'asc' },
    include: {
      buyer: { select: { id: true, name: true, avatarUrl: true } },
      seller: { select: { id: true, name: true, avatarUrl: true } },
    },
  });
}

async function loadParticipantMeeting(userId: string, meetingId: string) {
  const meeting = await db.meeting.findUnique({ where: { id: meetingId } });
  if (!meeting) throw errors.notFound('Meeting not found');
  if (meeting.buyerId !== userId && meeting.sellerId !== userId) {
    throw errors.forbidden('You are not part of this meeting');
  }
  return meeting;
}

export async function joinMeeting(userId: string, meetingId: string, displayName: string) {
  const meeting = await loadParticipantMeeting(userId, meetingId);
  const token = await getVideoProvider().token({
    roomId: meeting.roomId ?? meeting.id,
    identity: userId,
    name: displayName,
  });
  if (meeting.status === MeetingStatus.SCHEDULED) {
    await db.meeting.update({ where: { id: meetingId }, data: { status: MeetingStatus.LIVE } });
  }
  return { roomId: meeting.roomId ?? meeting.id, joinUrl: meeting.joinUrl, token };
}

export async function completeMeeting(userId: string, meetingId: string) {
  const meeting = await loadParticipantMeeting(userId, meetingId);
  await db.meeting.update({ where: { id: meetingId }, data: { status: MeetingStatus.COMPLETED } });

  let upgraded: { socialAccountId: string; tier: VerificationTier } | null = null;
  if (meeting.purpose === MeetingPurpose.VERIFICATION && meeting.socialAccountId) {
    const account = await db.socialAccount.findUnique({ where: { id: meeting.socialAccountId } });
    if (account) {
      const tier = resolveTier({
        apiVerified: account.verificationTier === VerificationTier.API_VERIFIED,
        liveConfirmed: true,
        publicCheckPassed: !!account.publicCheckPassed,
      });
      await db.socialAccount.update({
        where: { id: account.id },
        data: { meetingId, verificationTier: tier, verifiedAt: new Date() },
      });
      upgraded = { socialAccountId: account.id, tier };
      await notify(db, meeting.sellerId, NotificationKind.VERIFICATION, 'Verification updated', `Your account is now ${tier.replace('_', '-').toLowerCase()}.`, '/verify');
    }
  }
  return { status: MeetingStatus.COMPLETED, upgraded };
}

/**
 * Conversations + messaging. Outgoing message bodies are contact-masked
 * (domain/contact-mask) before persistence - the raw text is never stored, only
 * a `rawHadContact` moderation flag. Realtime fan-out is best-effort.
 */
import { db } from '@/lib/db';
import { maskContactInfo } from '@/lib/domain/contact-mask';
import { getRealtimeProvider } from '@/lib/adapters/realtime';
import { notify } from './notification-service';
import { errors } from '@/server/errors';
import { NotificationKind, type Prisma } from '@prisma/client';

type Db = typeof db | Prisma.TransactionClient;

export async function getOrCreateConversation(
  client: Db,
  userA: string,
  userB: string,
  orderId?: string,
) {
  const [a, b] = [userA, userB].sort();
  if (orderId) {
    const existing = await client.conversation.findUnique({ where: { orderId } });
    if (existing) return existing;
    return client.conversation.create({ data: { participantAId: a, participantBId: b, orderId } });
  }
  const existing = await client.conversation.findFirst({
    where: { participantAId: a, participantBId: b, orderId: null },
  });
  return existing ?? client.conversation.create({ data: { participantAId: a, participantBId: b } });
}

export async function startConversation(userId: string, otherId: string) {
  if (userId === otherId) throw errors.badRequest('You cannot message yourself');
  const other = await db.user.findUnique({ where: { id: otherId }, select: { id: true } });
  if (!other) throw errors.notFound('User not found');
  return getOrCreateConversation(db, userId, otherId);
}

const participantSelect = { select: { id: true, name: true, avatarUrl: true } };

export async function listConversations(userId: string) {
  const convs = await db.conversation.findMany({
    where: { OR: [{ participantAId: userId }, { participantBId: userId }] },
    orderBy: { lastMessageAt: 'desc' },
    include: {
      participantA: participantSelect,
      participantB: participantSelect,
      order: { select: { orderNumber: true, status: true } },
      messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      _count: { select: { messages: { where: { senderId: { not: userId }, readAt: null } } } },
    },
  });
  return convs.map((c) => {
    const other = c.participantAId === userId ? c.participantB : c.participantA;
    return {
      id: c.id,
      other,
      lastMessage: c.messages[0]?.body ?? null,
      lastMessageAt: c.lastMessageAt,
      orderNumber: c.order?.orderNumber ?? null,
      unread: c._count.messages,
    };
  });
}

export async function getConversationForUser(userId: string, conversationId: string) {
  const conv = await db.conversation.findUnique({
    where: { id: conversationId },
    include: {
      participantA: participantSelect,
      participantB: participantSelect,
      order: { select: { id: true, orderNumber: true, status: true } },
      messages: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!conv) throw errors.notFound('Conversation not found');
  if (conv.participantAId !== userId && conv.participantBId !== userId) {
    throw errors.forbidden('You are not part of this conversation');
  }
  await db.message.updateMany({
    where: { conversationId, senderId: { not: userId }, readAt: null },
    data: { readAt: new Date() },
  });
  const other = conv.participantAId === userId ? conv.participantB : conv.participantA;
  return { ...conv, other };
}

export async function sendMessage(userId: string, conversationId: string, rawBody: string) {
  const conv = await db.conversation.findUnique({ where: { id: conversationId } });
  if (!conv) throw errors.notFound('Conversation not found');
  if (conv.participantAId !== userId && conv.participantBId !== userId) {
    throw errors.forbidden('You are not part of this conversation');
  }
  const { masked, hadContact } = maskContactInfo(rawBody);

  const message = await db.$transaction(async (tx) => {
    const m = await tx.message.create({
      data: { conversationId, senderId: userId, body: masked, rawHadContact: hadContact },
    });
    await tx.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } });
    return m;
  });

  const recipient = conv.participantAId === userId ? conv.participantBId : conv.participantAId;
  try {
    await getRealtimeProvider().publish(`conversation:${conversationId}`, 'message', {
      id: message.id,
      senderId: userId,
      body: message.body,
      createdAt: message.createdAt,
    });
  } catch {
    /* best-effort */
  }
  await notify(db, recipient, NotificationKind.MESSAGE, 'New message', message.body.slice(0, 80), `/messages/${conversationId}`);
  return message;
}

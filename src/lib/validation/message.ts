import { z } from 'zod';

export const startConversationSchema = z.object({
  participantId: z.string().min(1),
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1, 'Type a message').max(4000),
});

import { z } from 'zod';
import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { addScreenshot } from '@/lib/services/seller-service';
import { strArray } from '@/lib/json';

export const POST = withRole(Role.SELLER, async (req, session) => {
  const { socialAccountId, url } = await parseBody(
    req,
    z.object({ socialAccountId: z.string().min(1), url: z.string().url() }),
  );
  const account = await addScreenshot(session.sub, socialAccountId, url);
  return ok({ id: account.id, count: strArray(account.proofScreenshotUrls).length });
});

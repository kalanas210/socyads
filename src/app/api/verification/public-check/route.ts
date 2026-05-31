import { Role } from '@prisma/client';
import { withRole, ok, parseBody } from '@/server/api';
import { publicCheckSchema } from '@/lib/validation/seller';
import { runPublicCheck } from '@/lib/services/seller-service';

export const POST = withRole(Role.SELLER, async (req, session) => {
  const { socialAccountId } = await parseBody(req, publicCheckSchema);
  const account = await runPublicCheck(session.sub, socialAccountId);
  return ok({
    id: account.id,
    publicCheckPassed: account.publicCheckPassed,
    publicCheckFetched: account.publicCheckFetched,
    verificationTier: account.verificationTier,
  });
});

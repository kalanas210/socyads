import type { Platform, VerificationTier } from '@prisma/client';
import { VerificationBadge } from '@/components/verification-badge';
import { PlatformIcon, PLATFORM_LABEL } from '@/components/platform-icon';
import { TIER_META } from '@/lib/domain/verification';
import { formatCompact } from '@/lib/utils';

export interface SocialAccountLike {
  id: string;
  platform: Platform;
  handle: string;
  profileUrl: string;
  claimedFollowers: number;
  verifiedFollowers: number | null;
  verificationTier: VerificationTier;
}

export function SocialAccounts({ accounts }: { accounts: SocialAccountLike[] }) {
  if (accounts.length === 0) {
    return <p className="text-sm text-muted-foreground">No connected accounts yet.</p>;
  }
  return (
    <div className="space-y-3">
      {accounts.map((a) => {
        const followers = a.verifiedFollowers ?? a.claimedFollowers;
        const isVerified = a.verifiedFollowers != null;
        return (
          <div key={a.id} className="flex items-center gap-3 rounded-xl border bg-card p-3.5">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary">
              <PlatformIcon platform={a.platform} className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">{PLATFORM_LABEL[a.platform]}</span>
                <span className="truncate text-xs text-muted-foreground">{a.handle}</span>
              </div>
              <p className="text-xs text-muted-foreground">{TIER_META[a.verificationTier].description}</p>
            </div>
            <div className="ml-auto shrink-0 text-right">
              <p className="font-display text-sm font-bold">{formatCompact(followers)}</p>
              <p className="text-[11px] text-muted-foreground">{isVerified ? 'verified' : 'claimed'}</p>
            </div>
            <VerificationBadge tier={a.verificationTier} size="sm" className="shrink-0" />
          </div>
        );
      })}
    </div>
  );
}

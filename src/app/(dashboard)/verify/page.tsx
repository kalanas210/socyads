import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, Youtube, ArrowRight } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { getVerificationData } from '@/lib/services/seller-service';
import { VerifyAccountActions } from './verify-actions';
import { VerificationBadge } from '@/components/verification-badge';
import { PlatformIcon, PLATFORM_LABEL } from '@/components/platform-icon';
import { TIER_META } from '@/lib/domain/verification';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { formatCompact } from '@/lib/utils';
import { strArray } from '@/lib/json';

export const metadata: Metadata = { title: 'Verification' };
export const dynamic = 'force-dynamic';

export default async function VerifyPage() {
  const user = (await getCurrentUser())!;
  const profile = await getVerificationData(user.id);

  if (!profile) {
    return (
      <EmptyState
        icon={BadgeCheck}
        title="Apply to become a seller first"
        description="Submit your application, then verify your channels here."
        action={
          <Button asChild>
            <Link href="/sell/apply">Start application</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Verification</h1>
        <p className="text-sm text-muted-foreground">
          Verified audience numbers build trust and win more orders. We always show buyers exactly how
          each number was confirmed.
        </p>
      </div>

      {/* Tier legend */}
      <Card className="grid gap-3 p-5 sm:grid-cols-3">
        {(['API_VERIFIED', 'LIVE_VERIFIED', 'SELF_REPORTED'] as const).map((t) => (
          <div key={t}>
            <VerificationBadge tier={t} />
            <p className="mt-1.5 text-xs text-muted-foreground">{TIER_META[t].description}</p>
          </div>
        ))}
      </Card>

      {/* YouTube connect */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-lg bg-red-50 text-red-600">
            <Youtube className="size-5" />
          </div>
          <div>
            <p className="font-semibold">Connect YouTube</p>
            <p className="text-sm text-muted-foreground">Pull real subscriber numbers via Google for instant API-verification.</p>
          </div>
        </div>
        <Button asChild>
          <a href="/api/verification/youtube/start">
            Connect <ArrowRight className="size-4" />
          </a>
        </Button>
      </Card>

      {/* Accounts */}
      <div>
        <h2 className="mb-3 font-display text-lg font-semibold">Your accounts</h2>
        {profile.socialAccounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No accounts yet. Add them in your application.</p>
        ) : (
          <div className="space-y-3">
            {profile.socialAccounts.map((a) => (
              <Card key={a.id} className="p-5">
                <div className="flex items-center gap-3">
                  <div className="grid size-10 place-items-center rounded-lg bg-secondary">
                    <PlatformIcon platform={a.platform} className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{PLATFORM_LABEL[a.platform]}</span>
                      <span className="truncate text-xs text-muted-foreground">{a.handle}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatCompact(a.verifiedFollowers ?? a.claimedFollowers)}{' '}
                      {a.verifiedFollowers ? 'verified' : 'claimed'} followers
                      {strArray(a.proofScreenshotUrls).length > 0 &&
                        ` · ${strArray(a.proofScreenshotUrls).length} screenshot(s)`}
                    </p>
                  </div>
                  <VerificationBadge tier={a.verificationTier} />
                </div>
                {a.platform !== 'YOUTUBE' && (
                  <div className="mt-4 border-t pt-4">
                    <VerifyAccountActions
                      account={{
                        id: a.id,
                        platform: a.platform,
                        verificationTier: a.verificationTier,
                        publicCheckPassed: a.publicCheckPassed,
                      }}
                    />
                    <p className="mt-2 text-xs text-muted-foreground">
                      Live-verification completes after a meeting screen-share (schedule one from Meetings).
                    </p>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

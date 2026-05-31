'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ShieldCheck, ScanSearch } from 'lucide-react';
import type { Platform, VerificationTier } from '@prisma/client';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Uploader } from '@/components/upload/uploader';
import { postJson, ApiError } from '@/lib/api-client';

export function VerifyAccountActions({
  account,
}: {
  account: { id: string; platform: Platform; verificationTier: VerificationTier; publicCheckPassed: boolean | null };
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function publicCheck() {
    setBusy(true);
    try {
      const res = await postJson<{ publicCheckPassed: boolean }>('/api/verification/public-check', {
        socialAccountId: account.id,
      });
      toast.success(res.publicCheckPassed ? 'Public count matches ✓' : 'Public count mismatch flagged');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Check failed');
    } finally {
      setBusy(false);
    }
  }

  async function onScreenshot(url: string) {
    try {
      await postJson('/api/verification/screenshot', { socialAccountId: account.id, url });
      toast.success('Screenshot added');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed');
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="outline" onClick={publicCheck} disabled={busy}>
        {busy ? <Spinner /> : <ScanSearch className="size-4" />} Public cross-check
      </Button>
      <Uploader
        folder="verification"
        label="Add screenshot proof"
        accept="image/*"
        onChange={onScreenshot}
        className="w-auto border-solid px-3 py-1.5"
      />
      {account.publicCheckPassed != null && (
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ShieldCheck className={`size-3.5 ${account.publicCheckPassed ? 'text-success' : 'text-destructive'}`} />
          {account.publicCheckPassed ? 'Cross-check passed' : 'Cross-check flagged'}
        </span>
      )}
    </div>
  );
}

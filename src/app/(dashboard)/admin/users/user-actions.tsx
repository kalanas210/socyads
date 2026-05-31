'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { postJson, ApiError } from '@/lib/api-client';

export function UserActiveToggle({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const [checked, setChecked] = React.useState(active);
  const [busy, setBusy] = React.useState(false);

  async function toggle(next: boolean) {
    setBusy(true);
    setChecked(next);
    try {
      await postJson(`/api/admin/users/${id}`, { active: next });
      toast.success(next ? 'User activated' : 'User deactivated');
      router.refresh();
    } catch (err) {
      setChecked(!next);
      toast.error(err instanceof ApiError ? err.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return <Switch checked={checked} onCheckedChange={toggle} disabled={busy} aria-label="Toggle active" />;
}

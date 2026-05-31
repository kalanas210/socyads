'use client';

import * as React from 'react';
import { Upload, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export function Uploader({
  folder,
  label,
  value,
  onChange,
  accept = 'image/*,application/pdf',
  className,
}: {
  folder: string;
  label: string;
  value?: string;
  onChange: (url: string) => void;
  accept?: string;
  className?: string;
}) {
  const [busy, setBusy] = React.useState(false);

  async function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    const form = new FormData();
    form.append('file', file);
    form.append('folder', folder);
    try {
      const res = await fetch('/api/uploads', { method: 'POST', body: form });
      const json = (await res.json()) as { ok: boolean; data?: { url: string }; error?: { message: string } };
      if (!res.ok || !json.ok || !json.data) throw new Error(json.error?.message ?? 'Upload failed');
      onChange(json.data.url);
      toast.success('Uploaded');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-lg border border-dashed p-3 text-sm transition hover:border-primary/40',
        value && 'border-success/50 bg-success/5',
        className,
      )}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary">
        {busy ? <Spinner /> : value ? <Check className="size-4 text-success" /> : <Upload className="size-4 text-muted-foreground" />}
      </span>
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {value ? value.split('/').pop() : 'Click to upload (max 8MB)'}
        </span>
      </span>
      <input type="file" accept={accept} className="hidden" onChange={handle} disabled={busy} />
    </label>
  );
}

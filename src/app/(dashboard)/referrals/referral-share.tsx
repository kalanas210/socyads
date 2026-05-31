'use client';

import * as React from 'react';
import { Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

export function ReferralShare({ code, link }: { code: string; link: string }) {
  const [copied, setCopied] = React.useState<'code' | 'link' | null>(null);

  async function copy(text: string, which: 'code' | 'link') {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      toast.success('Copied');
      setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error('Copy failed');
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1 text-xs font-medium text-muted-foreground">Your code</p>
        <div className="flex gap-2">
          <code className="flex h-10 flex-1 items-center rounded-lg border bg-secondary/50 px-3 font-mono text-sm font-semibold">
            {code}
          </code>
          <Button variant="outline" size="icon" onClick={() => copy(code, 'code')}>
            {copied === 'code' ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
          </Button>
        </div>
      </div>
      <div>
        <p className="mb-1 text-xs font-medium text-muted-foreground">Shareable link</p>
        <div className="flex gap-2">
          <input
            readOnly
            value={link}
            className="h-10 flex-1 truncate rounded-lg border bg-background px-3 text-sm"
          />
          <Button variant="outline" onClick={() => copy(link, 'link')}>
            {copied === 'link' ? <Check className="size-4 text-success" /> : <Copy className="size-4" />} Copy
          </Button>
        </div>
      </div>
    </div>
  );
}

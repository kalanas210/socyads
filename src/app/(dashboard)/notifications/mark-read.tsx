'use client';

import { useRouter } from 'next/navigation';
import { CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { postJson } from '@/lib/api-client';

export function MarkAllRead() {
  const router = useRouter();
  async function markRead() {
    try {
      await postJson('/api/notifications/read');
    } finally {
      router.refresh();
    }
  }
  return (
    <Button variant="outline" size="sm" onClick={markRead}>
      <CheckCheck className="size-4" /> Mark all read
    </Button>
  );
}

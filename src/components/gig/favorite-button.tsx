'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { postJson, ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';

export function FavoriteButton({
  gigId,
  slug,
  initialFavorited,
  isAuthed,
}: {
  gigId: string;
  slug: string;
  initialFavorited: boolean;
  isAuthed: boolean;
}) {
  const router = useRouter();
  const [favorited, setFavorited] = React.useState(initialFavorited);
  const [busy, setBusy] = React.useState(false);

  async function toggle() {
    if (!isAuthed) {
      router.push(`/login?next=${encodeURIComponent(`/gig/${slug}`)}`);
      return;
    }
    setBusy(true);
    try {
      const res = await postJson<{ favorited: boolean }>('/api/favorites', { gigId });
      setFavorited(res.favorited);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={toggle} disabled={busy} aria-pressed={favorited}>
      <Heart className={cn('size-4', favorited && 'fill-destructive text-destructive')} />
      {favorited ? 'Saved' : 'Save'}
    </Button>
  );
}

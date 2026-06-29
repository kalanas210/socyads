'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Mic, MicOff, Video as VideoIcon, VideoOff, PhoneOff, BadgeCheck, ScreenShare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { postJson, ApiError } from '@/lib/api-client';
import { initials, cn } from '@/lib/utils';

export function MockRoom({
  meetingId,
  myName,
  otherName,
  isVerification,
}: {
  meetingId: string;
  myName: string;
  otherName: string;
  isVerification: boolean;
}) {
  const router = useRouter();
  const [mic, setMic] = React.useState(true);
  const [cam, setCam] = React.useState(true);
  const [connected, setConnected] = React.useState(false);
  const [completing, setCompleting] = React.useState(false);

  React.useEffect(() => {
    postJson(`/api/meetings/${meetingId}/join`, {})
      .then(() => setConnected(true))
      .catch(() => setConnected(true));
  }, [meetingId]);

  async function complete() {
    setCompleting(true);
    try {
      const res = await postJson<{ upgraded: { tier: string } | null }>(`/api/meetings/${meetingId}/complete`, {});
      toast.success(
        res.upgraded ? `Meeting complete - account is now ${res.upgraded.tier.replace('_', '-').toLowerCase()}` : 'Meeting complete',
      );
      router.push('/meetings');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed');
      setCompleting(false);
    }
  }

  const tiles = [
    { name: otherName, self: false },
    { name: myName, self: true },
  ];

  return (
    <div className="mx-auto flex h-[calc(100dvh-9rem)] max-w-4xl flex-col">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {connected ? 'Connected' : 'Connecting…'} · simulated room
        </p>
        {isVerification && (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-medium text-warning-foreground">
            <BadgeCheck className="size-3.5" /> Verification screen-share
          </span>
        )}
      </div>

      <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
        {tiles.map((t) => (
          <div key={t.name} className="relative grid place-items-center overflow-hidden rounded-2xl bg-foreground text-background">
            <div className="absolute inset-0 gradient-mesh opacity-30" />
            <div className="relative grid size-20 place-items-center rounded-full bg-background/10 text-2xl font-bold">
              {initials(t.name)}
            </div>
            <span className="absolute bottom-3 left-3 rounded-md bg-background/15 px-2 py-0.5 text-xs">
              {t.name} {t.self && '(you)'}
            </span>
            {t.self && !cam && (
              <span className="absolute right-3 top-3"><VideoOff className="size-4 opacity-70" /></span>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        <Button variant={mic ? 'secondary' : 'destructive'} size="icon" onClick={() => setMic((v) => !v)} className="rounded-full">
          {mic ? <Mic className="size-5" /> : <MicOff className="size-5" />}
        </Button>
        <Button variant={cam ? 'secondary' : 'destructive'} size="icon" onClick={() => setCam((v) => !v)} className="rounded-full">
          {cam ? <VideoIcon className="size-5" /> : <VideoOff className="size-5" />}
        </Button>
        <Button variant="secondary" size="icon" className="rounded-full" onClick={() => toast('Screen-share simulated')}>
          <ScreenShare className="size-5" />
        </Button>
        <Button variant="destructive" className="rounded-full" onClick={() => router.push('/meetings')}>
          <PhoneOff className="size-5" /> Leave
        </Button>
        <Button className={cn('rounded-full', !isVerification && 'hidden')} onClick={complete} disabled={completing}>
          {completing ? <Spinner /> : <BadgeCheck className="size-5" />} Complete & verify
        </Button>
        {!isVerification && (
          <Button variant="outline" className="rounded-full" onClick={complete} disabled={completing}>
            {completing && <Spinner />} End meeting
          </Button>
        )}
      </div>
    </div>
  );
}

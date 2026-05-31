'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CalendarPlus } from 'lucide-react';
import type { MeetingPurpose } from '@prisma/client';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { postJson, ApiError } from '@/lib/api-client';

interface Contact {
  id: string;
  name: string;
}
interface Account {
  id: string;
  label: string;
}

export function ScheduleMeeting({ contacts, accounts }: { contacts: Contact[]; accounts: Account[] }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [otherUserId, setOtherUserId] = React.useState(contacts[0]?.id ?? '');
  const [when, setWhen] = React.useState('');
  const [duration, setDuration] = React.useState('30');
  const [purpose, setPurpose] = React.useState<MeetingPurpose>('GENERAL');
  const [socialAccountId, setSocialAccountId] = React.useState<string>('');

  async function submit() {
    if (!otherUserId || !when) {
      toast.error('Pick a person and time');
      return;
    }
    setBusy(true);
    try {
      await postJson('/api/meetings', {
        otherUserId,
        scheduledAt: new Date(when).toISOString(),
        durationMins: Number(duration),
        purpose,
        socialAccountId: purpose === 'VERIFICATION' && socialAccountId ? socialAccountId : undefined,
      });
      toast.success('Meeting scheduled');
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not schedule');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={contacts.length === 0}>
          <CalendarPlus className="size-4" /> Schedule meeting
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule a meeting</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Field label="With">
            <Select value={otherUserId} onValueChange={setOtherUserId}>
              <SelectTrigger><SelectValue placeholder="Pick a contact" /></SelectTrigger>
              <SelectContent>
                {contacts.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date & time">
              <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </Field>
            <Field label="Duration (min)">
              <Input type="number" min={15} step={15} value={duration} onChange={(e) => setDuration(e.target.value)} />
            </Field>
          </div>
          <Field label="Purpose">
            <Select value={purpose} onValueChange={(v) => setPurpose(v as MeetingPurpose)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="GENERAL">General</SelectItem>
                <SelectItem value="BRIEFING">Campaign briefing</SelectItem>
                <SelectItem value="VERIFICATION">Verification screen-share</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {purpose === 'VERIFICATION' && accounts.length > 0 && (
            <Field label="Account to verify" hint="Completing this call upgrades it to Live-verified.">
              <Select value={socialAccountId} onValueChange={setSocialAccountId}>
                <SelectTrigger><SelectValue placeholder="Select account" /></SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>
            {busy && <Spinner />} Schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

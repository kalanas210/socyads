'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus, X, ShieldCheck } from 'lucide-react';
import type { Platform } from '@prisma/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Uploader } from '@/components/upload/uploader';
import { CATEGORIES, PLATFORMS } from '@/lib/validation/common';
import { PLATFORM_LABEL } from '@/components/platform-icon';
import { postJson, ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';

interface Social {
  platform: Platform;
  handle: string;
  profileUrl: string;
  claimedFollowers: number;
}

export interface ApplicationInitial {
  professionalTitle?: string;
  bio?: string;
  location?: string;
  skills?: string[];
  categories?: string[];
  socials?: Social[];
}

export function SellerApplicationForm({ initial }: { initial?: ApplicationInitial }) {
  const router = useRouter();
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState(initial?.professionalTitle ?? '');
  const [bio, setBio] = React.useState(initial?.bio ?? '');
  const [location, setLocation] = React.useState(initial?.location ?? '');
  const [skills, setSkills] = React.useState<string[]>(initial?.skills ?? []);
  const [skillInput, setSkillInput] = React.useState('');
  const [categories, setCategories] = React.useState<string[]>(initial?.categories ?? []);
  const [socials, setSocials] = React.useState<Social[]>(
    initial?.socials?.length ? initial.socials : [{ platform: 'YOUTUBE', handle: '', profileUrl: '', claimedFollowers: 0 }],
  );
  const [idDoc, setIdDoc] = React.useState('');
  const [addressDoc, setAddressDoc] = React.useState('');

  function toggleCategory(c: string) {
    setCategories((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c].slice(0, 6)));
  }
  function updateSocial(i: number, patch: Partial<Social>) {
    setSocials((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  }

  async function submit() {
    setSaving(true);
    try {
      await postJson('/api/seller/apply', {
        professionalTitle: title.trim(),
        bio: bio.trim(),
        location: location.trim(),
        skills,
        categories,
        socials: socials.filter((s) => s.handle && s.profileUrl),
        kycIdDocUrl: idDoc || undefined,
        kycAddressProofUrl: addressDoc || undefined,
      });
      toast.success('Application submitted! Verify your channels next.');
      router.push('/verify');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not submit');
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Become a verified seller</h1>
        <p className="text-sm text-muted-foreground">
          Tell brands who you are. After submitting, connect your channels to get verified.
        </p>
      </div>

      <Card className="space-y-4 p-6">
        <h2 className="font-display font-semibold">Professional profile</h2>
        <Field label="Professional title" required>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Cricket YouTuber & match analyst" />
        </Field>
        <Field label="Bio" required hint="What makes your audience valuable to brands?">
          <Textarea rows={4} value={bio} onChange={(e) => setBio(e.target.value)} />
        </Field>
        <Field label="Location" required>
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, Country" />
        </Field>
        <Field label="Skills" required>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {skills.map((s) => (
              <span key={s} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs">
                {s}
                <button onClick={() => setSkills((p) => p.filter((x) => x !== s))}>
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
          <Input
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && skillInput.trim()) {
                e.preventDefault();
                setSkills((p) => Array.from(new Set([...p, skillInput.trim()])).slice(0, 15));
                setSkillInput('');
              }
            }}
            placeholder="Type a skill and press Enter"
          />
        </Field>
        <Field label="Categories" required>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggleCategory(c)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition',
                  categories.includes(c) ? 'border-primary bg-primary/10 text-primary' : 'hover:border-primary/40',
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </Field>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="font-display font-semibold">Social accounts</h2>
        <p className="-mt-2 text-sm text-muted-foreground">Add the channels you'll create content on.</p>
        {socials.map((s, i) => (
          <div key={i} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
            <Field label="Platform">
              <Select value={s.platform} onValueChange={(v) => updateSocial(i, { platform: v as Platform })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((p) => <SelectItem key={p} value={p}>{PLATFORM_LABEL[p]}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Handle">
              <Input value={s.handle} onChange={(e) => updateSocial(i, { handle: e.target.value })} placeholder="@yourchannel" />
            </Field>
            <Field label="Profile URL">
              <Input value={s.profileUrl} onChange={(e) => updateSocial(i, { profileUrl: e.target.value })} placeholder="https://…" />
            </Field>
            <Field label="Claimed followers">
              <Input type="number" min={0} value={s.claimedFollowers} onChange={(e) => updateSocial(i, { claimedFollowers: Number(e.target.value) })} />
            </Field>
            {socials.length > 1 && (
              <Button variant="ghost" size="sm" className="justify-self-start text-muted-foreground" onClick={() => setSocials((p) => p.filter((_, idx) => idx !== i))}>
                <X className="size-4" /> Remove
              </Button>
            )}
          </div>
        ))}
        {socials.length < 4 && (
          <Button variant="outline" size="sm" onClick={() => setSocials((p) => [...p, { platform: 'INSTAGRAM', handle: '', profileUrl: '', claimedFollowers: 0 }])}>
            <Plus className="size-4" /> Add account
          </Button>
        )}
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="font-display font-semibold">Identity verification (KYC)</h2>
        <p className="-mt-2 text-sm text-muted-foreground">Optional for the demo, required to receive payouts in production.</p>
        <Uploader folder="kyc" label="Government ID" value={idDoc} onChange={setIdDoc} />
        <Uploader folder="kyc" label="Proof of address" value={addressDoc} onChange={setAddressDoc} />
      </Card>

      <div className="flex items-center justify-between rounded-xl border bg-card p-4">
        <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="size-4 text-success" /> An admin reviews every application.
        </p>
        <Button onClick={submit} disabled={saving}>
          {saving && <Spinner />} Submit application
        </Button>
      </div>
    </div>
  );
}

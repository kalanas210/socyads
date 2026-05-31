'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Check, ArrowLeft, ArrowRight, Plus, X, Image as ImageIcon, Sparkles } from 'lucide-react';
import type { PackageTier, Platform } from '@prisma/client';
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
import { CATEGORIES, PLATFORMS } from '@/lib/validation/common';
import { PLATFORM_LABEL } from '@/components/platform-icon';
import { formatMoney } from '@/lib/money';
import { postJson, ApiError } from '@/lib/api-client';
import { cn, slugify } from '@/lib/utils';

const STEPS = ['Overview', 'Pricing', 'Description', 'Requirements', 'Media', 'Review'];

interface PkgForm {
  tier: PackageTier;
  title: string;
  description: string;
  priceUsd: number;
  deliveryDays: number;
  revisions: number;
  features: string[];
}

const defaultPackages: PkgForm[] = [
  { tier: 'BASIC', title: 'Starter', description: 'A single deliverable to get going.', priceUsd: 50, deliveryDays: 5, revisions: 1, features: ['1 deliverable', 'Brand mention'] },
  { tier: 'STANDARD', title: 'Growth', description: 'A dedicated, scripted integration.', priceUsd: 120, deliveryDays: 4, revisions: 2, features: ['1 deliverable', 'Dedicated segment', 'CTA + link'] },
  { tier: 'PREMIUM', title: 'Campaign', description: 'A full campaign with reporting.', priceUsd: 250, deliveryDays: 3, revisions: 5, features: ['Multiple deliverables', 'Scripted integration', 'Performance report'] },
];

export function GigWizard() {
  const router = useRouter();
  const [step, setStep] = React.useState(0);
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState('I will ');
  const [category, setCategory] = React.useState<string>('Cricket');
  const [subcategory, setSubcategory] = React.useState('');
  const [platform, setPlatform] = React.useState<Platform>('YOUTUBE');
  const [tagsText, setTagsText] = React.useState('');
  const [packages, setPackages] = React.useState<PkgForm[]>(defaultPackages);
  const [description, setDescription] = React.useState('');
  const [requirements, setRequirements] = React.useState(
    'Please share your brand name, target audience, key message, and any links or assets.',
  );
  const [images, setImages] = React.useState<string[]>(['']);
  const [videoUrl, setVideoUrl] = React.useState('');

  const tags = tagsText.split(',').map((t) => t.trim()).filter(Boolean);

  function updatePkg(i: number, patch: Partial<PkgForm>) {
    setPackages((prev) => prev.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  }

  function canNext(): boolean {
    if (step === 0) return title.trim().length >= 10 && !!category && !!platform;
    if (step === 2) return description.trim().length >= 40;
    if (step === 3) return requirements.trim().length >= 10;
    return true;
  }

  async function publish(submit: boolean) {
    setSaving(true);
    try {
      await postJson<{ id: string; slug: string; status: string }>('/api/gigs', {
        title: title.trim(),
        category,
        subcategory: subcategory.trim() || undefined,
        platform,
        tags,
        description: description.trim(),
        requirements: requirements.trim(),
        images: images.filter(Boolean),
        videoUrl: videoUrl.trim() || '',
        packages: packages.map((p) => ({
          tier: p.tier,
          title: p.title,
          description: p.description,
          priceCents: Math.round(p.priceUsd * 100),
          deliveryDays: p.deliveryDays,
          revisions: p.revisions,
          features: p.features.filter(Boolean),
        })),
        submit,
      });
      toast.success(submit ? 'Gig submitted for review!' : 'Draft saved');
      router.push('/sell/gigs');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not save gig');
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-bold">Create a gig</h1>
      <p className="text-sm text-muted-foreground">Publish a service for brands to order.</p>

      {/* Stepper */}
      <div className="my-6 flex items-center gap-1">
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <button
              onClick={() => i < step && setStep(i)}
              className={cn(
                'flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium transition',
                i === step ? 'bg-primary text-primary-foreground' : i < step ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <span className={cn('grid size-5 place-items-center rounded-full border text-[10px]', i <= step ? 'border-primary' : 'border-muted-foreground/40')}>
                {i < step ? <Check className="size-3" /> : i + 1}
              </span>
              <span className="hidden sm:inline">{s}</span>
            </button>
            {i < STEPS.length - 1 && <div className="h-px flex-1 bg-border" />}
          </React.Fragment>
        ))}
      </div>

      <Card className="p-6">
        {step === 0 && (
          <div className="space-y-4">
            <Field label="Gig title" hint="Start with “I will…”. Be specific.">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Platform">
                <Select value={platform} onValueChange={(v) => setPlatform(v as Platform)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map((p) => <SelectItem key={p} value={p}>{PLATFORM_LABEL[p]}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="Subcategory (optional)">
              <Input value={subcategory} onChange={(e) => setSubcategory(e.target.value)} placeholder="e.g. Match analysis" />
            </Field>
            <Field label="Tags" hint="Comma-separated keywords for search.">
              <Input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="cricket, analysis, sponsorship" />
            </Field>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-4 lg:grid-cols-3">
            {packages.map((p, i) => (
              <div key={p.tier} className="space-y-3 rounded-xl border p-4">
                <p className="font-display font-semibold">{p.tier}</p>
                <Field label="Name"><Input value={p.title} onChange={(e) => updatePkg(i, { title: e.target.value })} /></Field>
                <Field label="Price (USD)">
                  <Input type="number" min={5} value={p.priceUsd} onChange={(e) => updatePkg(i, { priceUsd: Number(e.target.value) })} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Days"><Input type="number" min={1} value={p.deliveryDays} onChange={(e) => updatePkg(i, { deliveryDays: Number(e.target.value) })} /></Field>
                  <Field label="Revisions"><Input type="number" min={0} value={p.revisions} onChange={(e) => updatePkg(i, { revisions: Number(e.target.value) })} /></Field>
                </div>
                <Field label="Short description"><Textarea rows={2} value={p.description} onChange={(e) => updatePkg(i, { description: e.target.value })} /></Field>
                <FeatureEditor features={p.features} onChange={(f) => updatePkg(i, { features: f })} />
              </div>
            ))}
          </div>
        )}

        {step === 2 && (
          <Field label="Gig description" hint="Describe exactly what the buyer gets. Min 40 characters.">
            <Textarea rows={10} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your service, your style, and what makes your audience valuable…" />
          </Field>
        )}

        {step === 3 && (
          <Field label="Buyer requirements" hint="What you need from the buyer to start.">
            <Textarea rows={8} value={requirements} onChange={(e) => setRequirements(e.target.value)} />
          </Field>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium">Gallery images (URLs)</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setImages((prev) => prev.map((_, i) => `https://picsum.photos/seed/${slugify(title) || 'gig'}-${i + 1}/800/500`).concat(prev.length < 3 ? [`https://picsum.photos/seed/${slugify(title) || 'gig'}-${prev.length + 1}/800/500`] : []))}
                >
                  <Sparkles className="size-4" /> Use sample images
                </Button>
              </div>
              <div className="space-y-2">
                {images.map((img, i) => (
                  <div key={i} className="flex gap-2">
                    <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-md border bg-secondary">
                      <ImageIcon className="size-4 text-muted-foreground" />
                    </div>
                    <Input value={img} onChange={(e) => setImages((prev) => prev.map((x, idx) => (idx === i ? e.target.value : x)))} placeholder="https://…" />
                    {images.length > 1 && (
                      <Button variant="ghost" size="icon" onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}>
                        <X className="size-4" />
                      </Button>
                    )}
                  </div>
                ))}
                {images.length < 5 && (
                  <Button variant="outline" size="sm" onClick={() => setImages((prev) => [...prev, ''])}>
                    <Plus className="size-4" /> Add image
                  </Button>
                )}
              </div>
            </div>
            <Field label="Video URL (optional)">
              <Input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/…" />
            </Field>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h3 className="font-display font-semibold">Review</h3>
            <ReviewRow label="Title" value={title} />
            <ReviewRow label="Category" value={`${category}${subcategory ? ` · ${subcategory}` : ''} · ${PLATFORM_LABEL[platform]}`} />
            <ReviewRow label="Packages" value={packages.map((p) => `${p.tier} ${formatMoney(p.priceUsd * 100)}`).join('  ·  ')} />
            <ReviewRow label="Tags" value={tags.join(', ') || '—'} />
            <ReviewRow label="Images" value={`${images.filter(Boolean).length} added`} />
            <p className="rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
              Submitting sends your gig to admin moderation. Once approved it goes live.
            </p>
          </div>
        )}
      </Card>

      <div className="mt-5 flex items-center justify-between">
        <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
          <ArrowLeft className="size-4" /> Back
        </Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => canNext() ? setStep((s) => s + 1) : toast.error('Please complete this step')}>
            Next <ArrowRight className="size-4" />
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => publish(false)} disabled={saving}>
              Save draft
            </Button>
            <Button onClick={() => publish(true)} disabled={saving}>
              {saving && <Spinner />} Submit for review
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function FeatureEditor({ features, onChange }: { features: string[]; onChange: (f: string[]) => void }) {
  const [val, setVal] = React.useState('');
  return (
    <div>
      <p className="mb-1 text-sm font-medium">Features</p>
      <div className="mb-2 space-y-1">
        {features.map((f, i) => (
          <div key={i} className="flex items-center gap-1 text-sm">
            <Check className="size-3.5 text-success" />
            <span className="flex-1 truncate">{f}</span>
            <button onClick={() => onChange(features.filter((_, idx) => idx !== i))}>
              <X className="size-3.5 text-muted-foreground" />
            </button>
          </div>
        ))}
      </div>
      <div className="flex gap-1">
        <Input className="h-8" value={val} onChange={(e) => setVal(e.target.value)} placeholder="Add feature" onKeyDown={(e) => {
          if (e.key === 'Enter' && val.trim()) { e.preventDefault(); onChange([...features, val.trim()]); setVal(''); }
        }} />
      </div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b pb-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

'use client';

import * as React from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { CATEGORIES, PLATFORMS } from '@/lib/validation/common';
import { PLATFORM_LABEL } from '@/components/platform-icon';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const TIERS = [
  { value: 'API_VERIFIED', label: 'API verified' },
  { value: 'LIVE_VERIFIED', label: 'Live verified' },
  { value: 'SELF_REPORTED', label: 'Self reported' },
];

/** Small uppercase label that heads each filter group, mirroring the Eyebrow rhythm. */
function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
      {children}
    </p>
  );
}

function useSetParam() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  return React.useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v === null || v === '') params.delete(k);
        else params.set(k, v);
      }
      params.delete('page');
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, sp],
  );
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
        active
          ? 'border-primary/50 bg-primary/10 text-primary'
          : 'border-border text-foreground/80 hover:border-foreground/30 hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

export function ExploreFilters() {
  const sp = useSearchParams();
  const setParam = useSetParam();
  const category = sp.get('category');
  const platform = sp.get('platform');
  const tier = sp.get('tier');
  const [min, setMin] = React.useState(sp.get('minPrice') ?? '');
  const [max, setMax] = React.useState(sp.get('maxPrice') ?? '');

  const hasFilters = category || platform || tier || sp.get('minPrice') || sp.get('maxPrice') || sp.get('q');

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="flex items-baseline justify-between border-b border-border/70 pb-4">
        <h2 className="font-display text-lg font-medium tracking-tight">Refine</h2>
        {hasFilters && (
          <button
            onClick={() => setParam({ category: null, platform: null, tier: null, minPrice: null, maxPrice: null, q: null })}
            className="text-xs font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="divide-y divide-border/70">
        <div className="py-6">
          <GroupLabel>Platform</GroupLabel>
          <div className="flex flex-wrap gap-2">
            <Pill active={!platform} onClick={() => setParam({ platform: null })}>
              All
            </Pill>
            {PLATFORMS.map((p) => (
              <Pill key={p} active={platform === p} onClick={() => setParam({ platform: p })}>
                {PLATFORM_LABEL[p]}
              </Pill>
            ))}
          </div>
        </div>

        <div className="py-6">
          <GroupLabel>Verification</GroupLabel>
          <div className="flex flex-wrap gap-2">
            <Pill active={!tier} onClick={() => setParam({ tier: null })}>
              Any
            </Pill>
            {TIERS.map((t) => (
              <Pill key={t.value} active={tier === t.value} onClick={() => setParam({ tier: t.value })}>
                {t.label}
              </Pill>
            ))}
          </div>
        </div>

        <div className="py-6">
          <GroupLabel>Category</GroupLabel>
          <div className="flex flex-wrap gap-2">
            <Pill active={!category} onClick={() => setParam({ category: null })}>
              All
            </Pill>
            {CATEGORIES.map((c) => (
              <Pill key={c} active={category === c} onClick={() => setParam({ category: c })}>
                {c}
              </Pill>
            ))}
          </div>
        </div>

        <div className="py-6">
          <GroupLabel>Budget (USD)</GroupLabel>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              placeholder="Min"
              value={min}
              onChange={(e) => setMin(e.target.value)}
              className="h-9"
            />
            <span className="text-sm text-muted-foreground">to</span>
            <Input
              type="number"
              min={0}
              placeholder="Max"
              value={max}
              onChange={(e) => setMax(e.target.value)}
              className="h-9"
            />
          </div>
          <Button
            size="sm"
            variant="outline"
            className="mt-3 w-full"
            onClick={() => setParam({ minPrice: min || null, maxPrice: max || null })}
          >
            Apply budget
          </Button>
        </div>
      </div>
    </aside>
  );
}

export function SortSelect() {
  const sp = useSearchParams();
  const setParam = useSetParam();
  return (
    <div className="flex items-center gap-2.5">
      <Label className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        Sort
      </Label>
      <Select
        value={sp.get('sort') ?? 'relevance'}
        onValueChange={(v) => setParam({ sort: v === 'relevance' ? null : v })}
      >
        <SelectTrigger className="h-9 w-[160px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="relevance">Most popular</SelectItem>
          <SelectItem value="rating">Top rated</SelectItem>
          <SelectItem value="newest">Newest</SelectItem>
          <SelectItem value="price_asc">Price: low to high</SelectItem>
          <SelectItem value="price_desc">Price: high to low</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

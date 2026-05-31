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
  { value: 'API_VERIFIED', label: 'API-verified' },
  { value: 'LIVE_VERIFIED', label: 'Live-verified' },
  { value: 'SELF_REPORTED', label: 'Self-reported' },
];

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
        'rounded-full border px-3 py-1 text-xs font-medium transition',
        active ? 'border-primary bg-primary/10 text-primary' : 'hover:border-primary/40',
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
    <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold">Filters</h2>
        {hasFilters && (
          <button
            onClick={() => setParam({ category: null, platform: null, tier: null, minPrice: null, maxPrice: null, q: null })}
            className="text-xs font-medium text-primary hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">Platform</p>
        <div className="flex flex-wrap gap-1.5">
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

      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">Verification</p>
        <div className="flex flex-wrap gap-1.5">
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

      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">Category</p>
        <div className="flex flex-wrap gap-1.5">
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

      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">Budget (USD)</p>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={0}
            placeholder="Min"
            value={min}
            onChange={(e) => setMin(e.target.value)}
            className="h-9"
          />
          <span className="text-muted-foreground">–</span>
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
          className="mt-2 w-full"
          onClick={() => setParam({ minPrice: min || null, maxPrice: max || null })}
        >
          Apply budget
        </Button>
      </div>
    </aside>
  );
}

export function SortSelect() {
  const sp = useSearchParams();
  const setParam = useSetParam();
  return (
    <div className="flex items-center gap-2">
      <Label className="text-xs text-muted-foreground">Sort</Label>
      <Select
        value={sp.get('sort') ?? 'relevance'}
        onValueChange={(v) => setParam({ sort: v === 'relevance' ? null : v })}
      >
        <SelectTrigger className="h-9 w-[150px]">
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

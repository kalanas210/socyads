'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export function SearchBar({ className, placeholder = 'Search creators & gigs…' }: { className?: string; placeholder?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = React.useState(params.get('q') ?? '');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    router.push(query ? `/explore?q=${encodeURIComponent(query)}` : '/explore');
  }

  return (
    <form onSubmit={submit} className={cn('relative w-full', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        aria-label="Search"
        className="h-10 w-full rounded-md border border-border bg-secondary/40 pl-9 pr-4 text-sm outline-none transition placeholder:text-muted-foreground hover:border-foreground/20 focus-visible:border-primary/50 focus-visible:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring"
      />
    </form>
  );
}

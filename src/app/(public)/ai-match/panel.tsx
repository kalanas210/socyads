'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { GigCard } from '@/components/gig/gig-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Stagger, StaggerItem } from '@/components/motion/reveal';
import { postJson, ApiError } from '@/lib/api-client';
import type { GigCardData } from '@/lib/queries/gig-card';

const EXAMPLES = [
  'A cricket YouTuber to promote our app, budget under $300',
  'Instagram lifestyle creator for a product launch reel',
  'TikTok creator for a viral sports challenge',
];

interface MatchResponse {
  gigs: GigCardData[];
  explanation: string;
}

export function AiMatchPanel() {
  const [query, setQuery] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<MatchResponse | null>(null);
  const [needsLogin, setNeedsLogin] = React.useState(false);

  async function run(q: string) {
    if (q.trim().length < 3) return;
    setLoading(true);
    setNeedsLogin(false);
    try {
      const res = await postJson<MatchResponse>('/api/ai/match', { query: q });
      setResult(res);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setNeedsLogin(true);
      } else {
        toast.error(err instanceof ApiError ? err.message : 'Match failed');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(query);
        }}
        className="relative"
      >
        <label className="mb-2.5 block text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Your brief
        </label>
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          rows={4}
          placeholder="Describe the creator and campaign you need."
          className="w-full resize-none rounded-lg border border-border bg-card p-4 pr-14 text-sm leading-relaxed text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus-visible:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button
          type="submit"
          size="icon"
          className="absolute bottom-3 right-3"
          disabled={loading}
          aria-label="Find matches"
        >
          {loading ? <Spinner /> : <ArrowRight className="size-4" />}
        </Button>
      </form>

      <div className="mt-5">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground/70">Try a brief</p>
        <div className="mt-3 flex flex-col divide-y divide-border/70 border-y border-border/70">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setQuery(ex);
                run(ex);
              }}
              className="group flex items-center justify-between gap-3 py-3 text-left text-sm text-foreground/85 transition-colors hover:text-primary"
            >
              <span>{ex}</span>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-primary" />
            </button>
          ))}
        </div>
      </div>

      {needsLogin && (
        <Card className="mt-8 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Sign in to use free AI matching.</p>
          <Button variant="outline" asChild>
            <Link href="/login?next=/ai-match">
              Log in <ArrowRight className="size-4" />
            </Link>
          </Button>
        </Card>
      )}

      {result && (
        <div className="mt-10 space-y-8">
          {/* Explanation: solid hairline panel, amber rule, no gradient */}
          <div className="border-l-2 border-primary/70 bg-card/40 py-1 pl-5">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
              Why these match
            </p>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {result.explanation}
            </p>
          </div>

          {result.gigs.length > 0 ? (
            <div>
              <div className="flex items-baseline justify-between border-b border-border/70 pb-4">
                <h2 className="font-display text-xl font-medium tracking-tight">Your shortlist</h2>
                <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground/70">
                  {result.gigs.length} matched
                </span>
              </div>
              <Stagger
                className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2"
                gap={0.06}
              >
                {result.gigs.map((g) => (
                  <StaggerItem key={g.id}>
                    <GigCard gig={g} />
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
          ) : (
            <p className="border-t border-border/70 pt-6 text-sm leading-relaxed text-muted-foreground">
              No close matches yet. Try widening your budget or platform.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

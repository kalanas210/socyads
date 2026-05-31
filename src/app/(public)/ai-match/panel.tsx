'use client';

import * as React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { GigCard } from '@/components/gig/gig-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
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
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          rows={3}
          placeholder="Describe the creator and campaign you need…"
          className="w-full resize-none rounded-xl border border-input bg-background p-4 pr-14 text-sm shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button type="submit" size="icon" className="absolute bottom-3 right-3 rounded-lg" disabled={loading}>
          {loading ? <Spinner /> : <ArrowRight className="size-4" />}
        </Button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            onClick={() => {
              setQuery(ex);
              run(ex);
            }}
            className="rounded-full border px-3 py-1 text-xs text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
          >
            {ex}
          </button>
        ))}
      </div>

      {needsLogin && (
        <Card className="mt-6 p-6 text-center">
          <p className="text-sm text-muted-foreground">Sign in to use free AI matching.</p>
          <Button className="mt-3" asChild>
            <Link href="/login?next=/ai-match">Log in</Link>
          </Button>
        </Card>
      )}

      {result && (
        <div className="mt-8 space-y-6">
          <Card className="bg-gradient-to-br from-brand/5 to-primary/5 p-5">
            <div className="flex items-start gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
                <Sparkles className="size-5" />
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed">{result.explanation}</p>
            </div>
          </Card>

          {result.gigs.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {result.gigs.map((g) => (
                <GigCard key={g.id} gig={g} />
              ))}
            </div>
          ) : (
            <p className="text-center text-sm text-muted-foreground">
              No close matches — try widening your budget or platform.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

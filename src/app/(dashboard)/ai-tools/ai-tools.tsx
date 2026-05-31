'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { Megaphone, FileText, Send, Sparkles, Copy } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import { Badge } from '@/components/ui/badge';
import { postJson, ApiError } from '@/lib/api-client';
import { cn } from '@/lib/utils';

type Feature = 'campaign-plan' | 'brief' | 'outreach';

const TOOLS: { key: Feature; label: string; icon: typeof Megaphone; placeholder: string }[] = [
  { key: 'campaign-plan', label: 'Campaign planner', icon: Megaphone, placeholder: 'Launch a cricket app to fans 18–34 with a $2,000 budget…' },
  { key: 'brief', label: 'Creative brief', icon: FileText, placeholder: 'A 30s reel promoting our energy drink, fun and high-energy…' },
  { key: 'outreach', label: 'Outreach writer', icon: Send, placeholder: 'cricket highlights' },
];

export function AiTools({ quota }: { quota: { freeRemaining: number; pointCost: number } }) {
  const [feature, setFeature] = React.useState<Feature>('campaign-plan');
  const [prompt, setPrompt] = React.useState('');
  const [output, setOutput] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [freeRemaining, setFreeRemaining] = React.useState(quota.freeRemaining);

  const tool = TOOLS.find((t) => t.key === feature)!;

  async function run() {
    if (prompt.trim().length < 5) {
      toast.error('Add a bit more detail');
      return;
    }
    setBusy(true);
    setOutput('');
    try {
      const res = await postJson<{ text: string; charged: number; freeRemaining: number }>('/api/ai/power', {
        feature,
        prompt,
      });
      setOutput(res.text);
      setFreeRemaining(res.freeRemaining);
      toast.success(res.charged > 0 ? `Used ${res.charged} points` : 'Used a free credit');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Generation failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {TOOLS.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setFeature(t.key);
                setOutput('');
              }}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition',
                feature === t.key ? 'border-primary bg-primary/10 text-primary' : 'hover:border-primary/40',
              )}
            >
              <t.icon className="size-4" /> {t.label}
            </button>
          ))}
        </div>
        <Badge variant="brand">
          <Sparkles className="size-3.5" />
          {freeRemaining > 0 ? `${freeRemaining} free left` : `${quota.pointCost} pts each`}
        </Badge>
      </div>

      <Card className="p-5">
        <Textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={tool.placeholder} />
        <div className="mt-3 flex justify-end">
          <Button onClick={run} disabled={busy}>
            {busy ? <Spinner /> : <Sparkles className="size-4" />} Generate
          </Button>
        </div>
      </Card>

      {output && (
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">{tool.label} result</p>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                navigator.clipboard.writeText(output).then(() => toast.success('Copied'));
              }}
            >
              <Copy className="size-4" /> Copy
            </Button>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-muted-foreground">{output}</pre>
        </Card>
      )}
    </div>
  );
}

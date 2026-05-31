import type { Metadata } from 'next';
import { Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { AiMatchPanel } from './panel';

export const metadata: Metadata = { title: 'AI Match' };

export default function AiMatchPage() {
  return (
    <div className="container-tight max-w-3xl py-12">
      <div className="mb-6 text-center">
        <Badge variant="brand" className="mb-3">
          <Sparkles className="size-3.5" /> Free for members
        </Badge>
        <h1 className="font-display text-3xl font-bold">Describe your campaign — get matched</h1>
        <p className="mt-2 text-muted-foreground">
          Our AI parses your intent, runs a semantic search over verified creators, and explains the
          best fits.
        </p>
      </div>
      <AiMatchPanel />
    </div>
  );
}

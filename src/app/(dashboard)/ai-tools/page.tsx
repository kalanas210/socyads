import type { Metadata } from 'next';
import { getCurrentUser } from '@/lib/auth/session';
import { getAiQuota } from '@/lib/services/ai-service';
import { AiTools } from './ai-tools';

export const metadata: Metadata = { title: 'AI tools' };
export const dynamic = 'force-dynamic';

export default async function AiToolsPage() {
  const user = (await getCurrentUser())!;
  const quota = await getAiQuota(user.id);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">AI power tools</h1>
        <p className="text-sm text-muted-foreground">
          Plan campaigns, draft briefs, and write outreach. {quota.limit} free uses each month, then{' '}
          {quota.pointCost} points per use.
        </p>
      </div>
      <AiTools quota={{ freeRemaining: quota.freeRemaining, pointCost: quota.pointCost }} />
    </div>
  );
}

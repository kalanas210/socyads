import { CheckCircle2 } from 'lucide-react';
import { listApplications } from '@/lib/services/admin-service';
import { ModerationActions } from '@/components/admin/moderation-actions';
import { SocialAccounts } from '@/components/verification/social-accounts';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { Badge } from '@/components/ui/badge';
import { initials } from '@/lib/utils';
import { strArray } from '@/lib/json';

export const dynamic = 'force-dynamic';

export default async function AdminApplicationsPage() {
  const apps = await listApplications();

  if (apps.length === 0) {
    return <EmptyState icon={CheckCircle2} title="No pending applications" description="You're all caught up." />;
  }

  return (
    <div className="space-y-4">
      {apps.map((a) => (
        <Card key={a.id} className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Avatar className="size-11">
                {a.user.avatarUrl && <AvatarImage src={a.user.avatarUrl} alt={a.user.name} />}
                <AvatarFallback>{initials(a.user.name)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{a.user.name}</p>
                <p className="text-sm text-muted-foreground">{a.professionalTitle || 'Not set'}</p>
                <p className="text-xs text-muted-foreground">
                  {a.user.email} · {a.location ?? 'no location'}
                </p>
              </div>
            </div>
            <ModerationActions endpoint={`/api/admin/applications/${a.id}`} rejectValue="REJECT" rejectLabel="Reject" />
          </div>

          {a.bio && <p className="mt-3 text-sm text-muted-foreground">{a.bio}</p>}

          <div className="mt-3 flex flex-wrap gap-1.5">
            {strArray(a.categories).map((c) => (
              <Badge key={c} variant="muted">
                {c}
              </Badge>
            ))}
          </div>

          {a.socialAccounts.length > 0 && (
            <div className="mt-4">
              <SocialAccounts accounts={a.socialAccounts} />
            </div>
          )}

          {(a.kycIdDocUrl || a.kycAddressProofUrl) && (
            <div className="mt-3 flex gap-3 text-xs">
              {a.kycIdDocUrl && (
                <a href={a.kycIdDocUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                  ID document
                </a>
              )}
              {a.kycAddressProofUrl && (
                <a href={a.kycAddressProofUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                  Address proof
                </a>
              )}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

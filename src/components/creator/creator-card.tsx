import Link from 'next/link';
import { Users } from 'lucide-react';
import type { Platform, VerificationTier } from '@prisma/client';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Rating } from '@/components/ui/rating';
import { VerificationBadge } from '@/components/verification-badge';
import { PlatformIcon } from '@/components/platform-icon';
import { tierRank } from '@/lib/domain/verification';
import { initials, formatCompact } from '@/lib/utils';

export interface CreatorCardData {
  userId: string;
  name: string;
  avatarUrl: string | null;
  title: string;
  location: string | null;
  rating: number;
  ratingCount: number;
  categories: string[];
  accounts: {
    platform: Platform;
    claimedFollowers: number;
    verifiedFollowers: number | null;
    verificationTier: VerificationTier;
  }[];
}

export function CreatorCard({ creator }: { creator: CreatorCardData }) {
  const bestTier =
    creator.accounts.slice().sort((a, b) => tierRank(b.verificationTier) - tierRank(a.verificationTier))[0]
      ?.verificationTier ?? ('SELF_REPORTED' as VerificationTier);
  const totalFollowers = creator.accounts.reduce(
    (s, a) => s + (a.verifiedFollowers ?? a.claimedFollowers),
    0,
  );

  return (
    <Link href={`/creators/${creator.userId}`} className="group block">
      <Card className="h-full p-5 transition hover:-translate-y-0.5 hover:shadow-card">
        <div className="flex items-start gap-3">
          <Avatar className="size-12">
            {creator.avatarUrl && <AvatarImage src={creator.avatarUrl} alt={creator.name} />}
            <AvatarFallback>{initials(creator.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold group-hover:text-primary">{creator.name}</p>
            <p className="truncate text-xs text-muted-foreground">{creator.title}</p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <VerificationBadge tier={bestTier} size="sm" />
          {creator.rating > 0 && <Rating value={creator.rating} count={creator.ratingCount} />}
        </div>

        <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" /> {formatCompact(totalFollowers)} reach
          </span>
          <span className="flex items-center gap-1">
            {creator.accounts.slice(0, 3).map((a, i) => (
              <PlatformIcon key={i} platform={a.platform} className="size-3.5" />
            ))}
          </span>
        </div>

        {creator.categories.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {creator.categories.slice(0, 3).map((c) => (
              <Badge key={c} variant="muted">
                {c}
              </Badge>
            ))}
          </div>
        )}
      </Card>
    </Link>
  );
}

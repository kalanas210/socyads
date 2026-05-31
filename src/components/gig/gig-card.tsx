import Link from 'next/link';
import Image from 'next/image';
import { Star } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { VerificationBadge } from '@/components/verification-badge';
import { PlatformIcon, PLATFORM_LABEL } from '@/components/platform-icon';
import { formatMoney } from '@/lib/money';
import { initials } from '@/lib/utils';
import type { GigCardData } from '@/lib/queries/gig-card';

export function GigCard({ gig }: { gig: GigCardData }) {
  return (
    <Link href={`/gig/${gig.slug}`} className="group block focus-visible:outline-none">
      <Card className="overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-card group-focus-visible:ring-2 group-focus-visible:ring-ring">
        <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-secondary to-muted">
          {gig.image ? (
            <Image
              src={gig.image}
              alt={gig.title}
              fill
              sizes="(max-width: 768px) 100vw, 320px"
              className="object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="grid h-full place-items-center text-muted-foreground/40">
              <PlatformIcon platform={gig.platform} colored={false} className="size-10" />
            </div>
          )}
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {gig.promoted && <Badge variant="brand">Promoted</Badge>}
            <Badge variant="secondary" className="bg-background/90 backdrop-blur">
              <PlatformIcon platform={gig.platform} className="size-3" />
              {PLATFORM_LABEL[gig.platform]}
            </Badge>
          </div>
        </div>
        <div className="space-y-2.5 p-4">
          <div className="flex items-center gap-2">
            <Avatar className="size-6">
              {gig.sellerAvatar && <AvatarImage src={gig.sellerAvatar} alt={gig.sellerName} />}
              <AvatarFallback className="text-[10px]">{initials(gig.sellerName)}</AvatarFallback>
            </Avatar>
            <span className="truncate text-xs font-medium text-muted-foreground">
              {gig.sellerName}
            </span>
            <VerificationBadge tier={gig.tier} size="sm" className="ml-auto shrink-0" />
          </div>
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug transition-colors group-hover:text-primary">
            {gig.title}
          </h3>
          <div className="flex items-center justify-between border-t pt-2.5">
            <span className="inline-flex items-center gap-1 text-sm">
              <Star className="size-3.5 fill-warning text-warning" />
              <span className="font-semibold">{gig.rating > 0 ? gig.rating.toFixed(1) : 'New'}</span>
              {gig.reviewCount > 0 && (
                <span className="text-xs text-muted-foreground">({gig.reviewCount})</span>
              )}
            </span>
            <span className="text-xs text-muted-foreground">
              From{' '}
              <span className="text-sm font-bold text-foreground">
                {formatMoney(gig.fromPriceCents)}
              </span>
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

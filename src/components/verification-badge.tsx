import { VerificationTier } from '@prisma/client';
import { BadgeCheck, ShieldCheck, CircleDashed } from 'lucide-react';
import { TIER_META } from '@/lib/domain/verification';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const ICONS = {
  API_VERIFIED: BadgeCheck,
  LIVE_VERIFIED: ShieldCheck,
  SELF_REPORTED: CircleDashed,
} as const;

const VARIANT = {
  API_VERIFIED: 'success',
  LIVE_VERIFIED: 'warning',
  SELF_REPORTED: 'muted',
} as const;

/**
 * Server-safe verification badge (native title tooltip). Consistent across gig
 * cards, profiles, and search per the spec's transparency requirement.
 */
export function VerificationBadge({
  tier,
  size = 'default',
  className,
}: {
  tier: VerificationTier;
  size?: 'sm' | 'default';
  className?: string;
}) {
  const meta = TIER_META[tier];
  const Icon = ICONS[tier];
  return (
    <Badge
      variant={VARIANT[tier]}
      title={meta.description}
      className={cn(size === 'sm' && 'px-2 py-0 text-[10px]', className)}
    >
      <Icon />
      {meta.label}
    </Badge>
  );
}

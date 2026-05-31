import { Youtube, Instagram, Facebook, Music2, type LucideIcon } from 'lucide-react';
import { Platform } from '@prisma/client';
import { cn } from '@/lib/utils';

const ICONS: Record<Platform, LucideIcon> = {
  YOUTUBE: Youtube,
  INSTAGRAM: Instagram,
  FACEBOOK: Facebook,
  TIKTOK: Music2, // lucide has no TikTok glyph
};

const COLORS: Record<Platform, string> = {
  YOUTUBE: 'text-red-600',
  INSTAGRAM: 'text-pink-600',
  FACEBOOK: 'text-blue-600',
  TIKTOK: 'text-foreground',
};

export const PLATFORM_LABEL: Record<Platform, string> = {
  YOUTUBE: 'YouTube',
  INSTAGRAM: 'Instagram',
  FACEBOOK: 'Facebook',
  TIKTOK: 'TikTok',
};

export function PlatformIcon({
  platform,
  className,
  colored = true,
}: {
  platform: Platform;
  className?: string;
  colored?: boolean;
}) {
  const Icon = ICONS[platform];
  return <Icon className={cn('size-4', colored && COLORS[platform], className)} />;
}

'use client';

import useSWR from 'swr';
import type { Role } from '@prisma/client';
import { swrFetcher } from '@/lib/api-client';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  pointsBalance: number;
  referralCode: string;
}

export function useSession() {
  const { data, error, isLoading, mutate } = useSWR<SessionUser | null>(
    '/api/auth/me',
    swrFetcher,
    { revalidateOnFocus: true, shouldRetryOnError: false },
  );
  return { user: data ?? null, isLoading, error, mutate };
}

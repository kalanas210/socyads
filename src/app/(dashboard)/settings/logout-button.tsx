'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { postJson } from '@/lib/api-client';

export function LogoutButton() {
  const router = useRouter();
  async function logout() {
    try {
      await postJson('/api/auth/logout');
    } finally {
      router.push('/');
      router.refresh();
    }
  }
  return (
    <Button variant="outline" onClick={logout}>
      <LogOut className="size-4" /> Log out
    </Button>
  );
}

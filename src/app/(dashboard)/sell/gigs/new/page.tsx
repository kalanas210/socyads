import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, Lock } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GigWizard } from './wizard';

export const metadata: Metadata = { title: 'Create a gig' };
export const dynamic = 'force-dynamic';

export default async function NewGigPage() {
  const user = (await getCurrentUser())!;
  const profile = await db.sellerProfile.findUnique({ where: { userId: user.id } });

  if (!profile || profile.applicationStatus !== 'APPROVED') {
    const pending = profile?.applicationStatus === 'PENDING';
    return (
      <div className="mx-auto max-w-lg">
        <Card className="p-8 text-center">
          <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
            {pending ? <Clock className="size-6" /> : <Lock className="size-6" />}
          </div>
          <h1 className="font-display text-xl font-bold">
            {pending ? 'Application under review' : 'Become a verified seller first'}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {pending
              ? 'Your seller application is being reviewed. You can publish gigs once approved.'
              : 'Complete your seller application and get verified to start publishing gigs.'}
          </p>
          {!pending && (
            <Button className="mt-6" asChild>
              <Link href="/sell/apply">Start application</Link>
            </Button>
          )}
        </Card>
      </div>
    );
  }

  return <GigWizard />;
}

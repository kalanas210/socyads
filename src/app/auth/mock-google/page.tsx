import { Suspense } from 'react';
import { MockGoogleConsent } from './consent';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sign in with Google (dev)' };

export default function MockGooglePage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-muted/40 px-4">
      <Suspense>
        <MockGoogleConsent />
      </Suspense>
    </div>
  );
}

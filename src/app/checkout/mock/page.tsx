import { Suspense } from 'react';
import { MockCheckout } from './mock-checkout';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Checkout (dev)' };

export default function MockCheckoutPage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-muted/40 px-4">
      <Suspense>
        <MockCheckout />
      </Suspense>
    </div>
  );
}

/**
 * Fully-working dev payment provider. `createCheckout` returns an internal
 * checkout page URL; the user confirms there, and the server signs a webhook
 * event with HMAC-SHA256 and posts it to /api/payments/webhook/mock — so the
 * exact signature-verification + idempotency path used by real gateways runs in
 * dev too.
 */
import { env } from '@/lib/env';
import { hmacHex, timingSafeEqualHex } from '../signing';
import type {
  PaymentProvider,
  CreateCheckoutInput,
  CheckoutSession,
  VerifyWebhookInput,
  PaymentEvent,
  PaymentEventType,
} from './types';

const MOCK_SECRET = 'mock-payment-secret';

export interface MockEventBody {
  eventId: string;
  providerRef: string;
  type: PaymentEventType;
  amountCents?: number;
  currency?: string;
}

export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock';
  readonly supportsPayout = true;

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession> {
    const providerRef = `mock_${input.orderId}`;
    const url = new URL('/checkout/mock', env.APP_URL);
    url.searchParams.set('ref', providerRef);
    url.searchParams.set('orderId', input.orderId);
    url.searchParams.set('amount', String(input.amountCents));
    url.searchParams.set('currency', input.currency);
    url.searchParams.set('purpose', input.purpose);
    url.searchParams.set('returnUrl', input.returnUrl);
    return { provider: this.name, checkoutUrl: url.toString(), providerRef };
  }

  /** Sign a webhook body the way a real gateway would. Used by the mock confirm route. */
  static sign(rawBody: string): string {
    return hmacHex('sha256', MOCK_SECRET, rawBody);
  }

  async verifyWebhook({ rawBody, headers }: VerifyWebhookInput): Promise<PaymentEvent | null> {
    const sig = headers['x-mock-signature'] ?? '';
    if (!timingSafeEqualHex(sig, hmacHex('sha256', MOCK_SECRET, rawBody))) return null;
    const data = JSON.parse(rawBody) as MockEventBody;
    return {
      eventId: data.eventId,
      providerRef: data.providerRef,
      type: data.type,
      amountCents: data.amountCents,
      currency: data.currency,
      raw: data,
    };
  }

  async getStatus(): Promise<PaymentEventType> {
    return 'paid';
  }

  async payout(input: { orderId: string }): Promise<{ payoutRef: string }> {
    return { payoutRef: `mock_payout_${input.orderId}` };
  }
}

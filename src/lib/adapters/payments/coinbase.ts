/**
 * Coinbase Commerce (crypto) - hosted checkout via the Charges API + webhooks.
 * Docs: https://docs.cloud.coinbase.com/commerce/docs/
 *
 * Webhook signature: header `X-CC-Webhook-Signature` = HMAC-SHA256(rawBody, sharedSecret) hex.
 * NOTE: createCheckout makes a live API call; requires COINBASE_COMMERCE_API_KEY.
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

const API = 'https://api.commerce.coinbase.com';

export class CoinbasePaymentProvider implements PaymentProvider {
  readonly name = 'coinbase';
  readonly supportsPayout = false;

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession> {
    const res = await fetch(`${API}/charges`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CC-Api-Key': env.COINBASE_COMMERCE_API_KEY ?? '',
        'X-CC-Version': '2018-03-22',
      },
      body: JSON.stringify({
        name: 'CreatorHub',
        description: input.description,
        pricing_type: 'fixed_price',
        local_price: { amount: (input.amountCents / 100).toFixed(2), currency: input.currency },
        redirect_url: input.returnUrl,
        cancel_url: input.cancelUrl,
        metadata: { orderId: input.orderId, purpose: input.purpose, ...input.metadata },
      }),
    });
    if (!res.ok) throw new Error(`Coinbase Commerce charge failed: ${res.status}`);
    const json = (await res.json()) as { data: { code: string; hosted_url: string } };
    return {
      provider: this.name,
      providerRef: json.data.code,
      checkoutUrl: json.data.hosted_url,
      raw: json,
    };
  }

  async verifyWebhook({ rawBody, headers }: VerifyWebhookInput): Promise<PaymentEvent | null> {
    const sig = headers['x-cc-webhook-signature'] ?? '';
    const expected = hmacHex('sha256', env.COINBASE_COMMERCE_WEBHOOK_SECRET ?? '', rawBody);
    if (!timingSafeEqualHex(sig, expected)) return null;

    const parsed = JSON.parse(rawBody) as {
      event: { id: string; type: string; data: { code: string; metadata?: { orderId?: string } } };
    };
    const { event } = parsed;
    const type: PaymentEventType =
      event.type === 'charge:confirmed' || event.type === 'charge:resolved'
        ? 'paid'
        : event.type === 'charge:failed'
          ? 'failed'
          : event.type === 'charge:pending'
            ? 'pending'
            : 'unknown';
    return {
      eventId: event.id,
      providerRef: event.data.code,
      type,
      raw: parsed,
    };
  }

  async getStatus(providerRef: string): Promise<PaymentEventType> {
    const res = await fetch(`${API}/charges/${providerRef}`, {
      headers: { 'X-CC-Api-Key': env.COINBASE_COMMERCE_API_KEY ?? '', 'X-CC-Version': '2018-03-22' },
    });
    if (!res.ok) return 'unknown';
    const json = (await res.json()) as { data: { timeline: { status: string }[] } };
    const last = json.data.timeline.at(-1)?.status ?? '';
    if (last === 'COMPLETED' || last === 'RESOLVED') return 'paid';
    if (last === 'EXPIRED' || last === 'CANCELED') return 'failed';
    return 'pending';
  }
}

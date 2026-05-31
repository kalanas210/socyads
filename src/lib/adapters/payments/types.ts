/**
 * Unified payment abstraction. Every gateway (PayHere, WEBXPAY, Coinbase
 * Commerce, Binance Pay, CoinPayments) implements `PaymentProvider`; the app
 * never talks to a gateway SDK directly. A fully-working `mock` provider drives
 * local dev. Webhook handlers MUST verify signatures and be idempotent (keyed by
 * `PaymentEvent.eventId`).
 */

export interface CreateCheckoutInput {
  orderId: string;
  /** What this payment is for — funds an order's escrow, or buys points. */
  purpose: 'order' | 'points';
  amountCents: number;
  currency: string;
  description: string;
  customerEmail: string;
  customerName?: string;
  returnUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}

export interface CheckoutSession {
  provider: string;
  checkoutUrl: string;
  /** Gateway-side reference (charge/session/order id) used to correlate webhooks. */
  providerRef: string;
  raw?: unknown;
}

export type PaymentEventType = 'paid' | 'failed' | 'pending' | 'refunded' | 'unknown';

export interface PaymentEvent {
  /** Stable id used for idempotency. */
  eventId: string;
  /** Correlates to CheckoutSession.providerRef (and our Payment row). */
  providerRef: string;
  type: PaymentEventType;
  amountCents?: number;
  currency?: string;
  raw: unknown;
}

export interface VerifyWebhookInput {
  rawBody: string;
  headers: Record<string, string | undefined>;
  /** Parsed query params (some gateways sign via form/query, not JSON body). */
  query?: Record<string, string | undefined>;
}

export interface PayoutInput {
  orderId: string;
  amountCents: number;
  currency: string;
  destination: string; // seller payout handle / account ref
}

export interface PaymentProvider {
  readonly name: string;
  readonly supportsPayout: boolean;
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession>;
  /** Returns a normalized event, or null when the signature is invalid. */
  verifyWebhook(input: VerifyWebhookInput): Promise<PaymentEvent | null>;
  getStatus(providerRef: string): Promise<PaymentEventType>;
  payout?(input: PayoutInput): Promise<{ payoutRef: string }>;
}

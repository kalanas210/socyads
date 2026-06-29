/**
 * WEBXPAY (Sri Lanka) - hosted checkout via form POST + callback.
 * Docs: https://www.webxpay.com/  (Online Payment Gateway integration)
 *
 * Production WEBXPAY encrypts the order payload with the merchant's RSA PUBLIC
 * key and verifies the callback by RSA-decrypting the returned `payment` field
 * with the merchant PRIVATE key, then checking the embedded signature. RSA key
 * material is supplied by the merchant.
 *
 * Here we implement the form-POST checkout and a guarded callback parser. The
 * RSA decryption step is stubbed behind `WEBXPAY_SECRET_KEY` as an HMAC check so
 * the adapter is structurally complete; swap in real RSA verification with the
 * merchant keys before going live (see README go-live checklist).
 */
import { env } from '@/lib/env';
import { hmacHex, timingSafeEqualHex } from '../signing';
import { buildRedirectUrl } from './redirect';
import type {
  PaymentProvider,
  CreateCheckoutInput,
  CheckoutSession,
  VerifyWebhookInput,
  PaymentEvent,
  PaymentEventType,
} from './types';

const CHECKOUT_URL = 'https://stagingxpay.info/index.php?route=checkout/billing';

export class WebxpayPaymentProvider implements PaymentProvider {
  readonly name = 'webxpay';
  readonly supportsPayout = false;

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession> {
    const fields: Record<string, string> = {
      first_name: input.customerName ?? 'CreatorHub',
      email: input.customerEmail,
      contact_number: '0000000000',
      process_currency: input.currency,
      secret_key: env.WEBXPAY_SECRET_KEY ?? '',
      // In production `payment` is the RSA-encrypted "<orderId>|<amount>" string.
      payment: `${input.orderId}|${(input.amountCents / 100).toFixed(2)}`,
      custom_fields: Buffer.from(JSON.stringify({ orderId: input.orderId })).toString('base64'),
      return_url: input.returnUrl,
      cancel_url: input.cancelUrl,
    };
    return {
      provider: this.name,
      providerRef: input.orderId,
      checkoutUrl: buildRedirectUrl(CHECKOUT_URL, fields),
    };
  }

  async verifyWebhook({ rawBody, query }: VerifyWebhookInput): Promise<PaymentEvent | null> {
    const params = query ?? Object.fromEntries(new URLSearchParams(rawBody));
    const orderId = params['order_id'] ?? params['orderId'] ?? '';
    const statusCode = params['status_code'] ?? params['payment_status'] ?? '';
    const provided = params['signature'] ?? '';
    // Stub verification (replace with RSA-decrypt of `payment` in production).
    const expected = hmacHex('sha256', env.WEBXPAY_SECRET_KEY ?? '', `${orderId}|${statusCode}`);
    if (!provided || !timingSafeEqualHex(provided, expected)) return null;

    const type: PaymentEventType =
      statusCode === '00' || statusCode.toLowerCase() === 'success' ? 'paid' : 'failed';
    return { eventId: `webxpay_${orderId}_${statusCode}`, providerRef: orderId, type, raw: params };
  }

  async getStatus(): Promise<PaymentEventType> {
    return 'unknown';
  }
}

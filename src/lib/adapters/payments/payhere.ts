/**
 * PayHere (Sri Lanka) - hosted checkout via form POST + server-to-server notify
 * (IPN). Docs: https://support.payhere.lk/api-&-mobile-sdk/checkout-api
 *
 * Checkout hash:   UPPER(md5(merchant_id + order_id + amount + currency + UPPER(md5(merchant_secret))))
 * Notify md5sig:   UPPER(md5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + UPPER(md5(merchant_secret))))
 * status_code: 2 = success, 0 = pending, -1 cancelled, -2 failed, -3 chargeback
 *
 * NOTE: requires live credentials to test end-to-end; mock provider is used in dev.
 */
import { env } from '@/lib/env';
import { md5Hex, timingSafeEqualStr } from '../signing';
import { buildRedirectUrl } from './redirect';
import type {
  PaymentProvider,
  CreateCheckoutInput,
  CheckoutSession,
  VerifyWebhookInput,
  PaymentEvent,
  PaymentEventType,
} from './types';

function amount(input: number): string {
  return (input / 100).toFixed(2);
}

export class PayherePaymentProvider implements PaymentProvider {
  readonly name = 'payhere';
  readonly supportsPayout = false;

  private get base(): string {
    return env.PAYHERE_SANDBOX ? 'https://sandbox.payhere.lk/pay/checkout' : 'https://www.payhere.lk/pay/checkout';
  }

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession> {
    const merchantId = env.PAYHERE_MERCHANT_ID ?? '';
    const secret = env.PAYHERE_MERCHANT_SECRET ?? '';
    const amt = amount(input.amountCents);
    const hash = md5Hex(
      merchantId + input.orderId + amt + input.currency + md5Hex(secret).toUpperCase(),
    ).toUpperCase();

    const [firstName, ...rest] = (input.customerName ?? 'CreatorHub Customer').split(' ');
    const fields: Record<string, string> = {
      merchant_id: merchantId,
      return_url: input.returnUrl,
      cancel_url: input.cancelUrl,
      notify_url: `${env.APP_URL}/api/payments/webhook/payhere`,
      order_id: input.orderId,
      items: input.description,
      currency: input.currency,
      amount: amt,
      first_name: firstName || 'CreatorHub',
      last_name: rest.join(' ') || 'Customer',
      email: input.customerEmail,
      phone: '0000000000',
      address: 'N/A',
      city: 'Colombo',
      country: 'Sri Lanka',
      hash,
    };

    return {
      provider: this.name,
      providerRef: input.orderId,
      checkoutUrl: buildRedirectUrl(this.base, fields),
    };
  }

  async verifyWebhook({ query, rawBody }: VerifyWebhookInput): Promise<PaymentEvent | null> {
    const params = query ?? Object.fromEntries(new URLSearchParams(rawBody));
    const merchantId = params['merchant_id'] ?? '';
    const orderId = params['order_id'] ?? '';
    const payhereAmount = params['payhere_amount'] ?? '';
    const currency = params['payhere_currency'] ?? '';
    const statusCode = params['status_code'] ?? '';
    const localSig = (params['md5sig'] ?? '').toUpperCase();

    const expected = md5Hex(
      merchantId +
        orderId +
        payhereAmount +
        currency +
        statusCode +
        md5Hex(env.PAYHERE_MERCHANT_SECRET ?? '').toUpperCase(),
    ).toUpperCase();

    if (!timingSafeEqualStr(localSig, expected)) return null;

    const type: PaymentEventType =
      statusCode === '2' ? 'paid' : statusCode === '0' ? 'pending' : 'failed';
    return {
      eventId: `payhere_${orderId}_${statusCode}`,
      providerRef: orderId,
      type,
      amountCents: Math.round(Number(payhereAmount) * 100),
      currency,
      raw: params,
    };
  }

  async getStatus(): Promise<PaymentEventType> {
    return 'unknown'; // PayHere has no public status query; rely on IPN.
  }
}

/**
 * CoinPayments (crypto) - create_transaction API + IPN webhooks.
 * Docs: https://www.coinpayments.net/apidoc  /  https://www.coinpayments.net/merchant-tools-ipn
 *
 * API auth: header `HMAC` = HMAC-SHA512(postBody, PRIVATE_KEY) hex.
 * IPN auth: header `HMAC` = HMAC-SHA512(rawBody, IPN_SECRET) hex.
 * NOTE: createCheckout makes a live API call; requires CoinPayments keys.
 */
import { env } from '@/lib/env';
import { hmacHex, timingSafeEqualStr } from '../signing';
import type {
  PaymentProvider,
  CreateCheckoutInput,
  CheckoutSession,
  VerifyWebhookInput,
  PaymentEvent,
  PaymentEventType,
} from './types';

const API = 'https://www.coinpayments.net/api.php';

export class CoinpaymentsPaymentProvider implements PaymentProvider {
  readonly name = 'coinpayments';
  readonly supportsPayout = false;

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession> {
    const params = new URLSearchParams({
      version: '1',
      cmd: 'create_transaction',
      key: env.COINPAYMENTS_PUBLIC_KEY ?? '',
      amount: (input.amountCents / 100).toFixed(2),
      currency1: input.currency,
      currency2: 'BTC',
      buyer_email: input.customerEmail,
      item_name: input.description,
      invoice: input.orderId,
      custom: input.orderId,
      ipn_url: `${env.APP_URL}/api/payments/webhook/coinpayments`,
      success_url: input.returnUrl,
      cancel_url: input.cancelUrl,
    });
    const body = params.toString();
    const res = await fetch(API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        HMAC: hmacHex('sha512', env.COINPAYMENTS_PRIVATE_KEY ?? '', body),
      },
      body,
    });
    if (!res.ok) throw new Error(`CoinPayments create_transaction failed: ${res.status}`);
    const json = (await res.json()) as {
      error: string;
      result?: { txn_id: string; checkout_url: string };
    };
    if (json.error !== 'ok' || !json.result) throw new Error(`CoinPayments error: ${json.error}`);
    return {
      provider: this.name,
      providerRef: input.orderId,
      checkoutUrl: json.result.checkout_url,
      raw: json,
    };
  }

  async verifyWebhook({ rawBody, headers, query }: VerifyWebhookInput): Promise<PaymentEvent | null> {
    const sig = headers['hmac'] ?? '';
    const expected = hmacHex('sha512', env.COINPAYMENTS_IPN_SECRET ?? '', rawBody);
    if (!sig || !timingSafeEqualStr(sig, expected)) return null;

    const params = query ?? Object.fromEntries(new URLSearchParams(rawBody));
    const status = Number(params['status'] ?? '0');
    const type: PaymentEventType = status >= 100 || status === 2 ? 'paid' : status < 0 ? 'failed' : 'pending';
    return {
      eventId: `cp_${params['txn_id'] ?? params['custom']}_${status}`,
      providerRef: params['custom'] ?? params['invoice'] ?? '',
      type,
      currency: params['currency1'],
      raw: params,
    };
  }

  async getStatus(): Promise<PaymentEventType> {
    return 'unknown';
  }
}

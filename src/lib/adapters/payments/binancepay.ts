/**
 * Binance Pay (crypto) - order create API + webhook callbacks.
 * Docs: https://developer.binance.com/docs/binance-pay/api-order-create-v3
 *
 * Signature: HMAC-SHA512( `${timestamp}\n${nonce}\n${body}\n`, apiSecret ) hex, UPPERCASE.
 * Sent in `BinancePay-Signature` with `BinancePay-Timestamp` + `BinancePay-Nonce`.
 * NOTE: createCheckout makes a live API call; requires Binance Pay merchant keys.
 */
import { env } from '@/lib/env';
import { createHmac, randomBytes } from 'node:crypto';
import { timingSafeEqualStr } from '../signing';
import type {
  PaymentProvider,
  CreateCheckoutInput,
  CheckoutSession,
  VerifyWebhookInput,
  PaymentEvent,
  PaymentEventType,
} from './types';

const API = 'https://bpay.binanceapi.com/binancepay/openapi/v3/order';

function sign(secret: string, timestamp: string, nonce: string, body: string): string {
  return createHmac('sha512', secret)
    .update(`${timestamp}\n${nonce}\n${body}\n`, 'utf8')
    .digest('hex')
    .toUpperCase();
}

export class BinancePayPaymentProvider implements PaymentProvider {
  readonly name = 'binancepay';
  readonly supportsPayout = false;

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession> {
    const timestamp = String(Date.now());
    const nonce = randomBytes(16).toString('hex');
    const body = JSON.stringify({
      env: { terminalType: 'WEB' },
      merchantTradeNo: input.orderId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 32),
      orderAmount: Number((input.amountCents / 100).toFixed(2)),
      currency: input.currency,
      goods: { goodsType: '02', goodsCategory: '6000', referenceGoodsId: input.orderId, goodsName: 'CreatorHub' },
      returnUrl: input.returnUrl,
      cancelUrl: input.cancelUrl,
      webhookUrl: `${env.APP_URL}/api/payments/webhook/binancepay`,
    });
    const res = await fetch(API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'BinancePay-Timestamp': timestamp,
        'BinancePay-Nonce': nonce,
        'BinancePay-Certificate-SN': env.BINANCE_PAY_API_KEY ?? '',
        'BinancePay-Signature': sign(env.BINANCE_PAY_API_SECRET ?? '', timestamp, nonce, body),
      },
      body,
    });
    if (!res.ok) throw new Error(`Binance Pay order failed: ${res.status}`);
    const json = (await res.json()) as { data: { checkoutUrl: string; prepayId: string } };
    return {
      provider: this.name,
      providerRef: input.orderId,
      checkoutUrl: json.data.checkoutUrl,
      raw: json,
    };
  }

  async verifyWebhook({ rawBody, headers }: VerifyWebhookInput): Promise<PaymentEvent | null> {
    const timestamp = headers['binancepay-timestamp'] ?? '';
    const nonce = headers['binancepay-nonce'] ?? '';
    const sig = (headers['binancepay-signature'] ?? '').toUpperCase();
    const expected = sign(env.BINANCE_PAY_API_SECRET ?? '', timestamp, nonce, rawBody);
    if (!timingSafeEqualStr(sig, expected)) return null;

    const parsed = JSON.parse(rawBody) as { bizStatus: string; bizId: string; data: string };
    const data = JSON.parse(parsed.data) as { merchantTradeNo: string };
    const type: PaymentEventType =
      parsed.bizStatus === 'PAY_SUCCESS' ? 'paid' : parsed.bizStatus === 'PAY_CLOSED' ? 'failed' : 'pending';
    return { eventId: parsed.bizId, providerRef: data.merchantTradeNo, type, raw: parsed };
  }

  async getStatus(): Promise<PaymentEventType> {
    return 'unknown';
  }
}

import { env } from '@/lib/env';
import type { PaymentProvider } from './types';
import { MockPaymentProvider } from './mock';
import { PayherePaymentProvider } from './payhere';
import { WebxpayPaymentProvider } from './webxpay';
import { CoinbasePaymentProvider } from './coinbase';
import { BinancePayPaymentProvider } from './binancepay';
import { CoinpaymentsPaymentProvider } from './coinpayments';

export type PaymentProviderName =
  | 'mock'
  | 'payhere'
  | 'webxpay'
  | 'coinbase'
  | 'binancepay'
  | 'coinpayments';

/** Resolve a payment provider by name (defaults to the env-configured one). */
export function getPaymentProvider(name: string = env.PAYMENT_PROVIDER): PaymentProvider {
  switch (name) {
    case 'payhere':
      return new PayherePaymentProvider();
    case 'webxpay':
      return new WebxpayPaymentProvider();
    case 'coinbase':
      return new CoinbasePaymentProvider();
    case 'binancepay':
      return new BinancePayPaymentProvider();
    case 'coinpayments':
      return new CoinpaymentsPaymentProvider();
    case 'mock':
    default:
      return new MockPaymentProvider();
  }
}

export * from './types';
export { MockPaymentProvider } from './mock';

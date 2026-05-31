/**
 * Helper for gateways that require an HTML form POST (PayHere, WEBXPAY). We
 * encode the target action + fields and point the checkout URL at an internal
 * page (/checkout/redirect) that renders an auto-submitting form.
 */
import { env } from '@/lib/env';

export interface RedirectForm {
  action: string;
  method: 'POST' | 'GET';
  fields: Record<string, string>;
}

export function buildRedirectUrl(
  action: string,
  fields: Record<string, string>,
  method: 'POST' | 'GET' = 'POST',
): string {
  const payload: RedirectForm = { action, method, fields };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const url = new URL('/checkout/redirect', env.APP_URL);
  url.searchParams.set('p', encoded);
  return url.toString();
}

export function decodeRedirect(p: string): RedirectForm | null {
  try {
    const json = Buffer.from(p, 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as RedirectForm;
    if (!parsed.action || !parsed.fields) return null;
    return parsed;
  } catch {
    return null;
  }
}

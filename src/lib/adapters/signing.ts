/**
 * Shared crypto helpers for webhook signature verification. Uses node:crypto.
 * `timingSafeEqualHex` avoids leaking comparison timing.
 */
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

export function hmacHex(algo: string, secret: string, payload: string): string {
  return createHmac(algo, secret).update(payload, 'utf8').digest('hex');
}

export function hmacBase64(algo: string, secret: string, payload: string): string {
  return createHmac(algo, secret).update(payload, 'utf8').digest('base64');
}

export function md5Hex(payload: string): string {
  return createHash('md5').update(payload, 'utf8').digest('hex');
}

export function sha256Hex(payload: string): string {
  return createHash('sha256').update(payload, 'utf8').digest('hex');
}

/** Constant-time compare of two hex strings (returns false on length mismatch). */
export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

/** Constant-time compare of two arbitrary strings. */
export function timingSafeEqualStr(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

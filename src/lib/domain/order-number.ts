/**
 * Human-readable, collision-resistant order references: `CH-YYYYMMDD-XXXXXX`
 * where the suffix is Crockford base32 (no ambiguous I/L/O/U). Pure: the RNG is
 * injectable so it can be tested deterministically; the service passes a
 * crypto-backed RNG. See DECISIONS D-037.
 */

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // 32 symbols, Crockford-ish

export function generateOrderNumber(date: Date, rng: () => number = Math.random): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += ALPHABET[Math.floor(rng() * ALPHABET.length)];
  }
  return `CH-${y}${m}${d}-${suffix}`;
}

export const ORDER_NUMBER_RE = /^CH-\d{8}-[0-9A-HJKMNP-TV-Z]{6}$/;

/**
 * Server-side id/code generation using node:crypto.
 */
import { randomInt, randomBytes } from 'node:crypto';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no easily-confused chars

/** Human-friendly random code, e.g. referral codes: "K7M2QPA5". */
export function randomCode(length = 8): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  }
  return out;
}

/** A crypto-backed RNG in [0,1) for injecting into pure generators. */
export function cryptoRandom(): number {
  return randomInt(0, 1_000_000_000) / 1_000_000_000;
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('hex');
}

/**
 * Password hashing. bcryptjs (pure JS) for cross-platform reliability; swap to
 * argon2 in production via this same interface if desired (see DECISIONS D-014).
 */
import bcrypt from 'bcryptjs';

const COST = 12;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, COST);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

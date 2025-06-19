import crypto from 'crypto';

/**
 * Create a hash of the token for caching
 * This avoids storing the full token in cache keys
 */
export function createTokenHash(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generate a random string of specified length
 */
export function generateRandomString(length: number): string {
  return crypto.randomBytes(Math.ceil(length / 2))
    .toString('hex')
    .slice(0, length);
}
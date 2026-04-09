// lib/security.ts
/**
 * Security layer: private key is NEVER logged, stored, or sent to any server.
 * All signing happens client-side in the browser using ethers.js.
 * Keys are held only in memory and cleared after use.
 */

export function sanitizePrivateKey(raw: string): string {
  // Strip whitespace
  let key = raw.trim();
  // Remove 0x prefix if present (ethers handles both but normalize)
  if (key.startsWith('0x') || key.startsWith('0X')) {
    key = key.slice(2);
  }
  // Validate hex characters only
  if (!/^[0-9a-fA-F]{64}$/.test(key)) {
    throw new Error('Invalid private key format. Must be a 64-character hex string.');
  }
  return '0x' + key;
}

export function clearSensitiveData(ref: { current: string }): void {
  ref.current = '';
}

/** Rate limiter: max 100 tx/min across all chains */
const TX_WINDOW_MS = 60_000;
const TX_MAX = 100;

const txLog: number[] = [];

export function checkRateLimit(): void {
  const now = Date.now();
  // Purge entries older than 1 minute
  while (txLog.length > 0 && txLog[0] < now - TX_WINDOW_MS) {
    txLog.shift();
  }
  if (txLog.length >= TX_MAX) {
    throw new Error(`Rate limit reached: ${TX_MAX} transactions per minute. Please wait.`);
  }
  txLog.push(now);
}

export function getRateLimitStatus(): { used: number; max: number; remaining: number } {
  const now = Date.now();
  while (txLog.length > 0 && txLog[0] < now - TX_WINDOW_MS) {
    txLog.shift();
  }
  return { used: txLog.length, max: TX_MAX, remaining: TX_MAX - txLog.length };
}

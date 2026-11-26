/**
 * Sliding window in-memory rate limiter for PharmaPath backend routes.
 * Tracks requests by key (e.g. client IP or userId).
 */

interface RateLimitRecord {
  timestamps: number[];
}

const store = new Map<string, RateLimitRecord>();

// Cleanup stale keys every 5 minutes to prevent memory leak
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of store.entries()) {
      record.timestamps = record.timestamps.filter((ts) => now - ts < 60000);
      if (record.timestamps.length === 0) {
        store.delete(key);
      }
    }
  }, 5 * 60 * 1000).unref?.();
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetSeconds: number;
}

/**
 * Checks if the request is within limits.
 * @param key unique identifier (e.g. `auth:ip` or `assistant:ip`)
 * @param maxRequests maximum allowed requests within window
 * @param windowMs window size in milliseconds (defaults to 60,000ms / 1 min)
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number = 60000
): RateLimitResult {
  const now = Date.now();
  const record = store.get(key) || { timestamps: [] };

  // Filter timestamps within current sliding window
  record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);

  if (record.timestamps.length >= maxRequests) {
    const oldest = record.timestamps[0];
    const resetSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      resetSeconds,
    };
  }

  record.timestamps.push(now);
  store.set(key, record);

  return {
    allowed: true,
    remaining: maxRequests - record.timestamps.length,
    resetSeconds: Math.ceil(windowMs / 1000),
  };
}

export function resetRateLimit(key: string): void {
  store.delete(key);
}

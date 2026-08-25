import { LRUCache } from 'lru-cache';

interface RateLimitOptions {
  interval: number; // ms
  maxRequests: number;
}

interface TokenState {
  count: number;
  resetAt: number;
}

const RATE_LIMITS: Record<string, RateLimitOptions> = {
  'auth/login': { interval: 15 * 60 * 1000, maxRequests: 10 },        // 10 per 15 min
  'auth/register': { interval: 60 * 60 * 1000, maxRequests: 5 },       // 5 per hour
  'auth/forgot-password': { interval: 60 * 60 * 1000, maxRequests: 3 }, // 3 per hour
  default: { interval: 60 * 1000, maxRequests: 60 },                    // 60 per minute
};

const cache = new LRUCache<string, TokenState>({
  max: 10000,
  ttl: 60 * 60 * 1000, // 1 hour max TTL
});

/**
 * Check and increment rate limit counter.
 * Returns { success: true } if within limit, { success: false, retryAfter } if exceeded.
 */
export function rateLimit(
  ip: string,
  endpoint: string
): { success: boolean; retryAfter?: number } {
  const opts = RATE_LIMITS[endpoint] || RATE_LIMITS.default;
  const key = `${ip}:${endpoint}`;
  const now = Date.now();

  const state = cache.get(key);

  if (!state || now > state.resetAt) {
    // New window
    cache.set(key, { count: 1, resetAt: now + opts.interval });
    return { success: true };
  }

  if (state.count >= opts.maxRequests) {
    return {
      success: false,
      retryAfter: Math.ceil((state.resetAt - now) / 1000),
    };
  }

  cache.set(key, { count: state.count + 1, resetAt: state.resetAt });
  return { success: true };
}

/**
 * Get client IP from request headers
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') || 'unknown';
}

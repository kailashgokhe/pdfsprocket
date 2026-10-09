export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
  size(): number;
}

/**
 * In-memory sliding-window rate limiter, keyed by client identifier (usually IP).
 * Good enough for a single-node deployment; swap for Redis when scaling out.
 */
export function createRateLimiter(options: { windowMs: number; max: number }): RateLimiter {
  const hits = new Map<string, number[]>();
  const { windowMs, max } = options;

  const prune = (key: string, now: number): number[] => {
    const stamps = hits.get(key) ?? [];
    const cutoff = now - windowMs;
    const fresh = stamps.filter((t) => t > cutoff);
    if (fresh.length > 0) hits.set(key, fresh);
    else hits.delete(key);
    return fresh;
  };

  const cleaner = setInterval(() => {
    const now = Date.now();
    for (const key of hits.keys()) prune(key, now);
  }, windowMs);
  cleaner.unref();

  return {
    check(key: string): RateLimitResult {
      const now = Date.now();
      const fresh = prune(key, now);
      if (fresh.length >= max) {
        const oldest = fresh[0] ?? now;
        return { allowed: false, remaining: 0, retryAfterSeconds: Math.ceil((oldest + windowMs - now) / 1000) };
      }
      fresh.push(now);
      hits.set(key, fresh);
      return { allowed: true, remaining: max - fresh.length, retryAfterSeconds: 0 };
    },
    size(): number {
      return hits.size;
    },
  };
}

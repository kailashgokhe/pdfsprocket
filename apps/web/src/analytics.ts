/**
 * Fire-and-forget pageview beacon for the first-party analytics endpoint.
 *
 * It deliberately sends no cookies and nothing that identifies a person; the
 * server hashes (IP + user agent + day) only to count unique visitors and then
 * discards the raw values. Any failure is ignored so tracking can never break
 * a tool.
 */
export function trackPageview(path: string): void {
  if (typeof window === 'undefined') return;
  if (path === '/stats' || path.startsWith('/api/')) return;

  const payload = JSON.stringify({
    path,
    referrer: typeof document === 'undefined' ? '' : document.referrer,
  });

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      if (navigator.sendBeacon('/api/analytics/collect', blob)) return;
    }
    void fetch('/api/analytics/collect', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {
      /* analytics must never surface an error */
    });
  } catch {
    /* analytics must never surface an error */
  }
}

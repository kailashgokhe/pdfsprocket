declare const __SITE_ORIGIN__: string | undefined;

const FALLBACK = 'https://pdfsprocket.com';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);

export function normalizeOrigin(raw: string | undefined | null): string {
  if (!raw) return FALLBACK;
  let value = String(raw).trim();
  if (!value) return FALLBACK;
  if (!/^https?:\/\//i.test(value)) value = 'https://' + value;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return FALLBACK;
    if (LOCAL_HOSTS.has(url.hostname.toLowerCase())) return FALLBACK;
    return url.origin;
  } catch {
    return FALLBACK;
  }
}

const RAW = typeof __SITE_ORIGIN__ === 'string' ? __SITE_ORIGIN__ : undefined;

export const SITE_ORIGIN = normalizeOrigin(RAW);
export const SITE_NAME = 'PDFSprocket';

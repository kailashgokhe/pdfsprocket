import { createHmac } from 'node:crypto';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * First-party, cookieless pageview analytics.
 *
 * Privacy model:
 *  - No cookies, no client-side storage, no third-party scripts.
 *  - Raw IP addresses and user agents are never written to disk. They are mixed
 *    with a server secret and the UTC day into a short hash, which is only used
 *    to count unique visitors for that day.
 *  - Events are appended to one JSONL file per month so a crash loses at most
 *    the in-flight line.
 */

const MAX_PATH_LENGTH = 200;
const MAX_REFERRER_LENGTH = 120;

export interface AnalyticsEventInput {
  /** Page path such as "/compress-pdf". Query strings and hashes are dropped. */
  path: unknown;
  /** Full document.referrer, or an empty string. */
  referrer?: unknown;
  ip: string;
  userAgent: string;
}

export interface AnalyticsDay {
  date: string;
  pageviews: number;
  visitors: number;
}

export interface AnalyticsPage {
  path: string;
  pageviews: number;
  visitors: number;
}

export interface AnalyticsReferrer {
  source: string;
  pageviews: number;
}

export interface AnalyticsSummary {
  generatedAt: string;
  rangeDays: number;
  totals: { pageviews: number; visitors: number; days: number };
  days: AnalyticsDay[];
  pages: AnalyticsPage[];
  referrers: AnalyticsReferrer[];
}

export interface AnalyticsStoreOptions {
  /** Directory where the monthly JSONL files live. */
  dir: string;
  /** Server secret used to salt the anonymous visitor hash. */
  secret: string;
}

interface StoredEvent {
  t: number;
  p: string;
  r: string;
  v: string;
}

/** Keep only a clean, bounded page path. Returns null for anything invalid. */
export function normalizePath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let path = value.trim();
  const query = path.indexOf('?');
  if (query !== -1) path = path.slice(0, query);
  const hash = path.indexOf('#');
  if (hash !== -1) path = path.slice(0, hash);
  if (!path.startsWith('/')) return null;
  if (path.length > MAX_PATH_LENGTH) return null;
  if (path.length > 1) path = path.replace(/\/+$/, '');
  return path.length === 0 ? '/' : path;
}

/** Reduce a referrer URL to a short, readable source label. */
export function referrerSource(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) return 'direct';
  let host = '';
  try {
    host = new URL(value).hostname.toLowerCase();
  } catch {
    return 'other';
  }
  host = host.replace(/^www\./, '');
  if (host.length === 0) return 'other';
  return host.slice(0, MAX_REFERRER_LENGTH);
}

/** Deterministic, non-reversible visitor id that rotates every UTC day. */
export function visitorHash(secret: string, date: string, ip: string, userAgent: string): string {
  return createHmac('sha256', secret)
    .update(date)
    .update('\n')
    .update(ip)
    .update('\n')
    .update(userAgent)
    .digest('hex')
    .slice(0, 16);
}

function dayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function monthKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 7);
}

function parseEvent(line: string): StoredEvent | null {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const event = value as Record<string, unknown>;
  if (
    typeof event.t !== 'number' ||
    typeof event.p !== 'string' ||
    typeof event.r !== 'string' ||
    typeof event.v !== 'string'
  ) {
    return null;
  }
  return { t: event.t, p: event.p, r: event.r, v: event.v };
}

export interface AnalyticsStore {
  collect(input: AnalyticsEventInput): Promise<boolean>;
  summary(days: number): Promise<AnalyticsSummary>;
}

export function createAnalyticsStore(options: AnalyticsStoreOptions): AnalyticsStore {
  const { dir, secret } = options;
  let ready: Promise<void> | null = null;

  const ensureDir = (): Promise<void> => {
    ready ??= mkdir(dir, { recursive: true }).then(() => undefined);
    return ready;
  };

  async function collect(input: AnalyticsEventInput): Promise<boolean> {
    const path = normalizePath(input.path);
    if (!path) return false;

    const now = Date.now();
    const event: StoredEvent = {
      t: now,
      p: path,
      r: referrerSource(input.referrer),
      v: visitorHash(secret, dayKey(now), input.ip, input.userAgent),
    };

    await ensureDir();
    await appendFile(join(dir, `events-${monthKey(now)}.jsonl`), JSON.stringify(event) + '\n', 'utf8');
    return true;
  }

  async function summary(daysInput: number): Promise<AnalyticsSummary> {
    const rangeDays = Math.min(365, Math.max(1, Math.floor(Number.isFinite(daysInput) ? daysInput : 7)));

    const now = Date.now();
    const todayStart = Date.UTC(
      new Date(now).getUTCFullYear(),
      new Date(now).getUTCMonth(),
      new Date(now).getUTCDate(),
    );
    const startMs = todayStart - (rangeDays - 1) * 24 * 60 * 60 * 1000;

    // Every month file that can contain an event in the range.
    const files: string[] = [];
    const cursor = new Date(Date.UTC(new Date(startMs).getUTCFullYear(), new Date(startMs).getUTCMonth(), 1));
    while (cursor.getTime() <= now) {
      files.push(join(dir, `events-${cursor.toISOString().slice(0, 7)}.jsonl`));
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }

    let totalPageviews = 0;
    const totalVisitors = new Set<string>();
    const perDay = new Map<string, { pageviews: number; visitors: Set<string> }>();
    const perPage = new Map<string, { pageviews: number; visitors: Set<string> }>();
    const perReferrer = new Map<string, number>();

    for (const file of files) {
      let raw: string;
      try {
        raw = await readFile(file, 'utf8');
      } catch {
        continue; // month with no traffic yet
      }
      for (const line of raw.split('\n')) {
        if (line.length === 0) continue;
        const event = parseEvent(line);
        if (!event || event.t < startMs || event.t > now) continue;

        totalPageviews += 1;
        totalVisitors.add(event.v);

        const date = dayKey(event.t);
        const day = perDay.get(date) ?? { pageviews: 0, visitors: new Set<string>() };
        day.pageviews += 1;
        day.visitors.add(event.v);
        perDay.set(date, day);

        const page = perPage.get(event.p) ?? { pageviews: 0, visitors: new Set<string>() };
        page.pageviews += 1;
        page.visitors.add(event.v);
        perPage.set(event.p, page);

        perReferrer.set(event.r, (perReferrer.get(event.r) ?? 0) + 1);
      }
    }

    const days: AnalyticsDay[] = [];
    for (let index = 0; index < rangeDays; index += 1) {
      const date = dayKey(startMs + index * 24 * 60 * 60 * 1000);
      const day = perDay.get(date);
      days.push({ date, pageviews: day?.pageviews ?? 0, visitors: day?.visitors.size ?? 0 });
    }

    const pages = [...perPage.entries()]
      .map(([path, stats]) => ({ path, pageviews: stats.pageviews, visitors: stats.visitors.size }))
      .sort((a, b) => b.pageviews - a.pageviews || a.path.localeCompare(b.path))
      .slice(0, 50);

    const referrers = [...perReferrer.entries()]
      .map(([source, pageviews]) => ({ source, pageviews }))
      .sort((a, b) => b.pageviews - a.pageviews || a.source.localeCompare(b.source))
      .slice(0, 25);

    return {
      generatedAt: new Date(now).toISOString(),
      rangeDays,
      totals: { pageviews: totalPageviews, visitors: totalVisitors.size, days: rangeDays },
      days,
      pages,
      referrers,
    };
  }

  return { collect, summary };
}

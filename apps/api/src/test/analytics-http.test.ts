import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const analyticsDir = await mkdtemp(join(tmpdir(), 'sprocket-analytics-http-'));
const workspace = await mkdtemp(join(tmpdir(), 'sprocket-analytics-ws-'));

process.env.PDFSPROCKET_WORKSPACE = workspace;
process.env.PDFSPROCKET_ANALYTICS_DIR = analyticsDir;
process.env.PDFSPROCKET_ANALYTICS_TOKEN = 'test-analytics-token';
process.env.NODE_ENV = 'test';
process.env.PDFSPROCKET_RATE_MAX = '1000';

const { buildServer } = await import('../index.js');

const { app } = await buildServer();
await app.ready();

after(async () => {
  await app.close();
  await rm(analyticsDir, { recursive: true, force: true });
  await rm(workspace, { recursive: true, force: true });
});

const collect = (payload: unknown, headers: Record<string, string> = {}) =>
  app.inject({
    method: 'POST',
    url: '/api/analytics/collect',
    headers: { origin: 'https://pdfsprocket.com', 'content-type': 'application/json', ...headers },
    payload: JSON.stringify(payload),
  });

test('collect rejects requests from a foreign origin', async () => {
  const response = await collect({ path: '/compress-pdf' }, { origin: 'https://evil.example' });
  assert.equal(response.statusCode, 403);
});

test('collect rejects an invalid path', async () => {
  const response = await collect({ path: 'https://evil.example/x' });
  assert.equal(response.statusCode, 400);
});

test('collect stores a pageview and the protected summary returns it', async () => {
  const first = await collect({ path: '/compress-pdf?utm_source=test', referrer: 'https://www.google.com/search?q=x' });
  assert.equal(first.statusCode, 204);
  assert.equal(first.body, '');

  const second = await collect({ path: '/jpg-to-pdf', referrer: '' });
  assert.equal(second.statusCode, 204);

  const unauthorized = await app.inject({ method: 'GET', url: '/api/analytics/summary?days=7' });
  assert.equal(unauthorized.statusCode, 401);

  const wrongToken = await app.inject({
    method: 'GET',
    url: '/api/analytics/summary?days=7',
    headers: { authorization: 'Bearer nope' },
  });
  assert.equal(wrongToken.statusCode, 401);

  const summary = await app.inject({
    method: 'GET',
    url: '/api/analytics/summary?days=7',
    headers: { authorization: 'Bearer test-analytics-token' },
  });
  assert.equal(summary.statusCode, 200);

  const body = summary.json() as {
    totals: { pageviews: number; visitors: number };
    pages: { path: string; pageviews: number }[];
    referrers: { source: string; pageviews: number }[];
  };
  assert.equal(body.totals.pageviews, 2);
  assert.equal(body.totals.visitors, 1);
  assert.deepEqual(
    body.pages.map((page) => page.path).sort(),
    ['/compress-pdf', '/jpg-to-pdf'],
  );
  assert.equal(body.pages.find((page) => page.path === '/compress-pdf')?.pageviews, 1);
  assert.equal(body.referrers.find((referrer) => referrer.source === 'google.com')?.pageviews, 1);
  assert.equal(body.referrers.find((referrer) => referrer.source === 'direct')?.pageviews, 1);
});

test('robots.txt keeps the stats dashboard out of search engines', async () => {
  const response = await app.inject({ method: 'GET', url: '/robots.txt' });
  assert.equal(response.statusCode, 200);
  assert.match(response.body, /Disallow: \/stats/);
  assert.match(response.body, /Sitemap: https:\/\/pdfsprocket\.com\/sitemap\.xml/);
});

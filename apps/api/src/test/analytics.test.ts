import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAnalyticsStore, normalizePath, referrerSource, visitorHash } from '../analytics/store.js';

test('normalizePath keeps only clean page paths', () => {
  assert.equal(normalizePath('/compress-pdf'), '/compress-pdf');
  assert.equal(normalizePath('/compress-pdf?utm=1'), '/compress-pdf');
  assert.equal(normalizePath('/guides/compress-pdf-under-1mb#top'), '/guides/compress-pdf-under-1mb');
  assert.equal(normalizePath('/'), '/');
  assert.equal(normalizePath('/  '), '/');
  assert.equal(normalizePath('/tool/'), '/tool');
  assert.equal(normalizePath('/' + 'a'.repeat(200)), null);
  assert.equal(normalizePath('compress-pdf'), null);
  assert.equal(normalizePath('https://evil.example/'), null);
  assert.equal(normalizePath(42), null);
  assert.equal(normalizePath(undefined), null);
});

test('referrerSource reduces a referrer to a short host label', () => {
  assert.equal(referrerSource('https://www.google.com/search?q=pdf'), 'google.com');
  assert.equal(referrerSource('https://Example.COM/'), 'example.com');
  assert.equal(referrerSource(''), 'direct');
  assert.equal(referrerSource(undefined), 'direct');
  assert.equal(referrerSource('not a url'), 'other');
});

test('visitorHash is stable for a day and rotates across days', () => {
  const a = visitorHash('secret', '2026-12-03', '203.0.113.9', 'UA/1');
  const b = visitorHash('secret', '2026-12-03', '203.0.113.9', 'UA/1');
  const c = visitorHash('secret', '2026-12-04', '203.0.113.9', 'UA/1');
  const d = visitorHash('other', '2026-12-03', '203.0.113.9', 'UA/1');
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.notEqual(a, d);
  assert.match(a, /^[a-f0-9]{16}$/);
});

test('collect writes only hashed, anonymised events and summary aggregates them', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sprocket-analytics-unit-'));
  try {
    const store = createAnalyticsStore({ dir, secret: 'test-secret' });

    const accepted = await store.collect({
      path: '/compress-pdf?utm_source=test',
      referrer: 'https://www.google.com/search?q=pdf',
      ip: '203.0.113.9',
      userAgent: 'UnitTest/1.0',
    });
    assert.equal(accepted, true);

    // Same visitor (same IP + UA + day) counts once, but as a second pageview.
    await store.collect({
      path: '/compress-pdf',
      referrer: 'https://www.google.com/search?q=pdf',
      ip: '203.0.113.9',
      userAgent: 'UnitTest/1.0',
    });

    // Invalid paths are rejected and never written.
    assert.equal(
      await store.collect({ path: 'not-a-path', referrer: '', ip: '203.0.113.9', userAgent: 'UnitTest/1.0' }),
      false,
    );

    const files = await readdir(dir);
    assert.equal(files.length, 1);
    const file = files[0];
    assert.ok(file);
    const raw = await readFile(join(dir, file), 'utf8');
    assert.equal(raw.trim().split('\n').length, 2);
    assert.ok(!raw.includes('203.0.113.9'), 'raw IP must never be written');
    assert.ok(!raw.includes('UnitTest/1.0'), 'raw user agent must never be written');
    assert.ok(!raw.includes('utm_source'), 'query strings must be dropped');

    const summary = await store.summary(7);
    assert.equal(summary.rangeDays, 7);
    assert.equal(summary.totals.pageviews, 2);
    assert.equal(summary.totals.visitors, 1);
    assert.equal(summary.pages[0]?.path, '/compress-pdf');
    assert.equal(summary.pages[0]?.pageviews, 2);
    assert.equal(summary.referrers[0]?.source, 'google.com');
    assert.equal(summary.days.length, 7);

    const today = new Date().toISOString().slice(0, 10);
    const todayRow = summary.days.find((day) => day.date === today);
    assert.equal(todayRow?.pageviews, 2);
    assert.equal(todayRow?.visitors, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('summary clamps the requested range', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sprocket-analytics-range-'));
  try {
    const store = createAnalyticsStore({ dir, secret: 'test-secret' });
    assert.equal((await store.summary(0)).rangeDays, 1);
    assert.equal((await store.summary(Number.NaN)).rangeDays, 7);
    assert.equal((await store.summary(10_000)).rangeDays, 365);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PDFDocument } from 'pdf-lib';

process.env.PDFSPROCKET_WORKSPACE = await mkdtemp(join(tmpdir(), 'sprocket-api-'));
process.env.NODE_ENV = 'test';
process.env.PDFSPROCKET_RATE_MAX = '1000';

const { buildServer } = await import('../index.js');

const { app } = await buildServer();
await app.ready();

after(async () => {
  await app.close();
  await rm(process.env.PDFSPROCKET_WORKSPACE!, { recursive: true, force: true });
});

async function makePdf(pages: number): Promise<Buffer> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i += 1) doc.addPage([400, 600]);
  return Buffer.from(await doc.save({ useObjectStreams: true }));
}

async function submit(toolId: string, parts: { name: string; body: Buffer; filename?: string }[], fields: Record<string, string> = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  for (const part of parts) {
    form.append('files', new Blob([part.body], { type: 'application/pdf' }), part.filename ?? part.name);
  }
  return app.inject({ method: 'POST', url: `/api/tools/${toolId}/jobs`, payload: form });
}

async function poll(url: string, timeoutMs = 5000) {
  const start = Date.now();
  for (;;) {
    const res = await app.inject({ method: 'GET', url });
    const body = res.json<{ state: string; result?: { files: { filename: string }[] } }>();
    if (body.state === 'done' || body.state === 'failed') return { res, body };
    if (Date.now() - start > timeoutMs) throw new Error(`timeout polling ${url}`);
    await new Promise((r) => setTimeout(r, 25));
  }
}

test('health endpoint responds', async () => {
  const res = await app.inject({ method: 'GET', url: '/health' });
  assert.equal(res.statusCode, 200);
  assert.equal(res.json<{ status: string }>().status, 'ok');
});

test('/404 always answers HTTP 404 instead of serving the error page as a success', async () => {
  const res = await app.inject({ method: 'GET', url: '/404' });
  assert.equal(res.statusCode, 404);
});

test('unknown non-API pages answer HTTP 404', async () => {
  const res = await app.inject({ method: 'GET', url: '/this-page-does-not-exist' });
  assert.equal(res.statusCode, 404);
});

test('sitemap omits lastmod, error and private paths', async () => {
  const res = await app.inject({ method: 'GET', url: '/sitemap.xml' });
  assert.equal(res.statusCode, 200);
  assert.match(res.headers['content-type'] as string, /application\/xml/);
  const xml = res.body;
  assert.match(xml, /<urlset/);
  assert.ok(!xml.includes('<lastmod>'), 'sitemap must not publish build-time lastmod values');
  assert.ok(!xml.includes('/404</loc>'), 'sitemap must not list the error page');
  assert.ok(!xml.includes('/stats</loc>'), 'sitemap must not list the private stats page');
  assert.ok(xml.includes('/about</loc>'), 'sitemap must list real pages');
});

test('tool list exposes registered tools', async () => {
  const res = await app.inject({ method: 'GET', url: '/api/tools' });
  const { tools } = res.json<{ tools: { id: string }[] }>();
  const ids = tools.map((t) => t.id);
  for (const expected of ['merge-pdf', 'split-pdf', 'rotate-pdf', 'remove-pages', 'extract-pages', 'organize-pdf', 'page-numbers', 'watermark-pdf', 'crop-pdf', 'jpg-to-pdf', 'png-to-pdf', 'flatten-pdf', 'jpg-to-png', 'png-to-jpg', 'image-compressor', 'image-resizer', 'passport-photo-maker', 'signature-resizer']) {
    assert.ok(ids.includes(expected), `missing tool ${expected}`);
  }
});

test('every tool reports a boolean availability flag', async () => {
  const res = await app.inject({ method: 'GET', url: '/api/tools' });
  const { tools } = res.json<{ tools: { id: string; available: unknown }[] }>();
  assert.ok(tools.length > 0);
  for (const tool of tools) {
    assert.equal(typeof tool.available, 'boolean', `${tool.id} must expose a boolean available flag`);
  }
  // Tools backed only by bundled libraries are always available.
  const merge = tools.find((t) => t.id === 'merge-pdf');
  assert.equal(merge?.available, true);
});

test('unavailable tools reject job creation with 503', async () => {
  const res = await app.inject({ method: 'GET', url: '/api/tools' });
  const { tools } = res.json<{ tools: { id: string; available: boolean }[] }>();
  const unavailable = tools.find((t) => !t.available);
  if (!unavailable) return; // host has every optional binary installed
  const created = await submit(unavailable.id, [{ name: 'a', body: await makePdf(1), filename: 'x.pdf' }]);
  assert.equal(created.statusCode, 503);
  assert.equal(created.json<{ error: { code: string } }>().error.code, 'TOOL_UNAVAILABLE');
});

test('full merge workflow: upload → poll → download', async () => {
  const a = await makePdf(2);
  const b = await makePdf(3);

  const created = await submit('merge-pdf', [
    { name: 'a', body: a, filename: 'one.pdf' },
    { name: 'b', body: b, filename: 'two.pdf' },
  ]);
  assert.equal(created.statusCode, 202);
  const { jobId } = created.json<{ jobId: string }>();

  const polled = await poll(`/api/jobs/${jobId}`);
  assert.equal(polled.body.state, 'done');
  assert.equal(polled.body.result?.files.length, 1);

  const download = await app.inject({ method: 'GET', url: `/api/jobs/${jobId}/download` });
  assert.equal(download.statusCode, 200);
  assert.match(download.headers['content-disposition'] as string, /attachment/);

  const merged = await PDFDocument.load(download.rawPayload);
  assert.equal(merged.getPageCount(), 5);
});

test('unknown tool returns 404 with structured error', async () => {
  const res = await submit('nope', [{ name: 'a', body: await makePdf(1), filename: 'x.pdf' }]);
  assert.equal(res.statusCode, 404);
  const { error } = res.json<{ error: { code: string } }>();
  assert.equal(error.code, 'TOOL_NOT_FOUND');
});

test('non-multipart request is rejected', async () => {
  const res = await app.inject({ method: 'POST', url: '/api/tools/merge-pdf/jobs', payload: {} });
  assert.equal(res.statusCode, 400);
});

test('job with too few files is rejected', async () => {
  const res = await submit('merge-pdf', [{ name: 'a', body: await makePdf(1), filename: 'only.pdf' }]);
  assert.equal(res.statusCode, 400);
  assert.match(res.json<{ error: { message: string } }>().error.message, /at least 2/);
});

test('unknown job id returns 404', async () => {
  const res = await app.inject({ method: 'GET', url: '/api/jobs/does-not-exist' });
  assert.equal(res.statusCode, 404);
});

test('split workflow returns multiple downloadable files', async () => {
  const created = await submit(
    'split-pdf',
    [{ name: 'a', body: await makePdf(4), filename: 'deck.pdf' }],
    { options: JSON.stringify({ mode: 'every', every: 2 }) },
  );
  const { jobId } = created.json<{ jobId: string }>();
  const polled = await poll(`/api/jobs/${jobId}`);

  assert.equal(polled.body.state, 'done');
  assert.equal(polled.body.result?.files.length, 2);

  const second = await app.inject({ method: 'GET', url: `/api/jobs/${jobId}/download?index=1` });
  assert.equal(second.statusCode, 200);
  assert.equal((await PDFDocument.load(second.rawPayload)).getPageCount(), 2);
});


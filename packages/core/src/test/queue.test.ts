import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.PDFSPROCKET_WORKSPACE = await mkdtemp(join(tmpdir(), 'sprocket-'));

const { JobQueue, ToolRegistry, sweepExpiredWorkspaces, workspaceRoot, createWorkspace } = await import(
  '../index.js'
);
import type { ToolHandler, UploadedFile } from '../index.js';

type Queue = InstanceType<typeof JobQueue>;

after(async () => {
  await rm(workspaceRoot(), { recursive: true, force: true });
});

function tool(id: string, run: ToolHandler['run'], overrides: Partial<ToolHandler['descriptor']> = {}): ToolHandler {
  return {
    descriptor: {
      id,
      title: id,
      summary: '',
      category: 'organize',
      minFiles: 0,
      maxFiles: 5,
      maxBytesPerFile: 1024,
      ...overrides,
    },
    run,
  };
}

const file = (name: string, size = 4): UploadedFile => ({
  fieldName: 'files',
  filename: name,
  contentType: 'application/pdf',
  bytes: new Uint8Array(size),
});

test('enqueue rejects when too few files', () => {
  const queue = new JobQueue(
    new ToolRegistry().register(tool('t', async () => ({ files: [] }), { minFiles: 1 })),
  );
  assert.throws(() => queue.enqueue({ toolId: 't', files: [], options: {} }), /at least 1/);
});

test('enqueue rejects when file exceeds size cap', () => {
  const queue = new JobQueue(
    new ToolRegistry().register(tool('t', async () => ({ files: [] }), { maxBytesPerFile: 2 })),
  );
  assert.throws(() => queue.enqueue({ toolId: 't', files: [file('a.pdf', 10)], options: {} }), /exceeds/);
});

test('enqueue rejects unknown tool', () => {
  const queue = new JobQueue(new ToolRegistry());
  assert.throws(() => queue.enqueue({ toolId: 'ghost', files: [], options: {} }), /Unknown tool/);
});

test('job runs to done and reports result', async () => {
  const queue = new JobQueue(
    new ToolRegistry().register(
      tool('ok', async (ctx) => ({
        files: [{ filename: 'out.pdf', contentType: 'application/pdf', bytes: new Uint8Array([1, 2, 3]) }],
        warnings: [`saw ${ctx.files.length} file(s)`],
      })),
    ),
  );

  const jobId = queue.enqueue({ toolId: 'ok', files: [file('a.pdf'), file('b.pdf')], options: {} });
  const snapshot = await waitFor(queue, jobId);

  assert.equal(snapshot.state, 'done');
  assert.equal(snapshot.result?.files[0]?.filename, 'out.pdf');
  assert.equal(snapshot.result?.files[0]?.size, 3);
  assert.deepEqual(snapshot.result?.warnings, ['saw 2 file(s)']);
});

test('failed job surfaces a structured error', async () => {
  const queue = new JobQueue(
    new ToolRegistry().register(
      tool('boom', async () => {
        throw new Error('kaboom');
      }),
    ),
  );

  const jobId = queue.enqueue({ toolId: 'boom', files: [], options: {} });
  const snapshot = await waitFor(queue, jobId);

  assert.equal(snapshot.state, 'failed');
  assert.equal(snapshot.error?.code, 'PROCESSING_FAILED');
  assert.equal(snapshot.error?.message, 'kaboom');
});

test('option schema failure is reported before the job runs', () => {
  const schema = { parse: (_v: unknown) => { throw new Error('nope'); } };
  const queue = new JobQueue(
    new ToolRegistry().register(tool('strict', async () => ({ files: [] }), { optionsSchema: schema })),
  );
  assert.throws(() => queue.enqueue({ toolId: 'strict', files: [], options: {} }), /Invalid tool options/);
});

test('workspace is created and swept after TTL', async () => {
  const ws = await createWorkspace('sweep-test');
  assert.ok(ws.dir.endsWith('sweep-test'));
  const removed = await sweepExpiredWorkspaces(-1);
  assert.ok(removed >= 1, `expected at least one swept workspace, got ${removed}`);
});

test('sweep evicts finished jobs after the TTL', async () => {
  const queue = new JobQueue(new ToolRegistry().register(tool('ok', async () => ({ files: [] }))), { ttlMs: 0 });
  const jobId = queue.enqueue({ toolId: 'ok', files: [], options: {} });
  await waitFor(queue, jobId);
  assert.equal(queue.size(), 1);

  const removed = queue.sweep(Date.now() + 1);
  assert.equal(removed, 1);
  assert.equal(queue.size(), 0);
  assert.throws(() => queue.snapshot(jobId), /Unknown job/);
  queue.close();
});

test('sweep never removes active jobs', async () => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const queue = new JobQueue(
    new ToolRegistry().register(tool('block', async () => { await gate; return { files: [] }; })),
    { ttlMs: 0 },
  );
  const jobId = queue.enqueue({ toolId: 'block', files: [], options: {} });
  while (queue.snapshot(jobId).state !== 'processing') {
    await new Promise((resolve) => setTimeout(resolve, 5));
  }

  const removed = queue.sweep(Date.now() + 60_000);
  assert.equal(removed, 0);
  assert.equal(queue.size(), 1);

  release();
  const snapshot = await waitFor(queue, jobId);
  assert.equal(snapshot.state, 'done');
  queue.close();
});

async function waitFor(queue: Queue, jobId: string, timeoutMs = 3000) {
  const settled = () => {
    const state = queue.snapshot(jobId).state;
    return state === 'done' || state === 'failed';
  };
  const start = Date.now();
  while (!settled()) {
    if (Date.now() - start > timeoutMs) throw new Error('timeout waiting for job');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return queue.snapshot(jobId);
}

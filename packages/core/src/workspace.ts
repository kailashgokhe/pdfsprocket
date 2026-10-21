import { mkdir, rm, readdir, stat, writeFile, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { AppError } from './errors.js';
import type { WorkspaceHandle } from './types.js';

const ROOT = resolve(process.env.PDFSPROCKET_WORKSPACE ?? join(process.cwd(), 'runtime', 'jobs'));
export const DEFAULT_TTL_MS = 2 * 60 * 60 * 1000;

export function workspaceRoot(): string {
  return ROOT;
}

function assertInsideRoot(target: string): string {
  const normalized = target.replace(/\\/g, '/');
  if (!normalized.startsWith(`${ROOT.replace(/\\/g, '/')}/`)) {
    throw new AppError('BAD_REQUEST', 'Invalid path.');
  }
  return target;
}

export async function createWorkspace(jobId: string): Promise<WorkspaceHandle> {
  const dir = join(ROOT, jobId);
  await mkdir(dir, { recursive: true });

  const handle: WorkspaceHandle = {
    dir,
    path(...segments: string[]): string {
      return assertInsideRoot(resolve(dir, ...segments));
    },
    async write(name: string, data: Uint8Array): Promise<string> {
      const target = handle.path(name);
      await writeFile(target, data);
      return target;
    },
  };
  return handle;
}

/** Results stay on disk until the TTL sweeper removes them (2h, §8 of PLAN.md). */
export async function readResult(jobId: string, filename: string): Promise<Buffer> {
  const target = assertInsideRoot(join(ROOT, jobId, filename));
  try {
    return await readFile(target);
  } catch (cause) {
    throw new AppError('NOT_FOUND', 'The result has expired. Please run the tool again.', { cause });
  }
}

export async function removeWorkspace(jobId: string): Promise<void> {
  await rm(join(ROOT, jobId), { recursive: true, force: true });
}

export function newJobId(): string {
  return randomUUID();
}

/** Deletes workspaces older than the TTL. Safe to run on an interval. */
export async function sweepExpiredWorkspaces(ttlMs = DEFAULT_TTL_MS): Promise<number> {
  let removed = 0;
  let entries: string[];
  try {
    entries = await readdir(ROOT);
  } catch {
    return 0;
  }

  const now = Date.now();
  for (const entry of entries) {
    const target = join(ROOT, entry);
    try {
      const info = await stat(target);
      if (info.isDirectory() && now - info.mtimeMs > ttlMs) {
        await rm(target, { recursive: true, force: true });
        removed += 1;
      }
    } catch {
      // concurrent removal or vanished entry — ignore
    }
  }
  return removed;
}

export function startWorkspaceSweeper(ttlMs = DEFAULT_TTL_MS, intervalMs = 15 * 60 * 1000): NodeJS.Timeout {
  const timer = setInterval(() => {
    void sweepExpiredWorkspaces(ttlMs).catch(() => undefined);
  }, intervalMs);
  timer.unref();
  return timer;
}

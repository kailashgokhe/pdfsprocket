import { spawn } from 'node:child_process';
import { AppError } from '@pdfsprocket/core';

export interface BinaryResult {
  readonly stdout: Buffer;
  readonly stderr: string;
  readonly code: number;
}

const AVAILABILITY = new Map<string, Promise<string | null>>();

/**
 * Resolves a binary name to itself if it can be spawned, or null if not found.
 * Cached per process. Tries platform-specific aliases (e.g. gs / gswin64c).
 */
export function resolveBinary(candidates: string | string[]): Promise<string | null> {
  const list = Array.isArray(candidates) ? candidates : [candidates];
  const cacheKey = list.join('|');
  const cached = AVAILABILITY.get(cacheKey);
  if (cached) return cached;

  const probe = candidatesProbe(list);
  AVAILABILITY.set(cacheKey, probe);
  return probe;
}

async function candidatesProbe(list: string[]): Promise<string | null> {
  for (const candidate of list) {
    if (await canSpawn(candidate)) return candidate;
  }
  return null;
}

function canSpawn(binary: string): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const done = (value: boolean) => {
      if (!settled) {
        settled = true;
        resolve(value);
      }
    };
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(binary, ['--version'], { windowsHide: true, stdio: 'ignore' });
    } catch {
      done(false);
      return;
    }
    // Some launchers (notably LibreOffice's Windows soffice.exe) keep running
    // after --version instead of exiting. A successful spawn already proves the
    // binary exists, so stop waiting after a few seconds rather than hanging
    // server startup.
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // ignore
      }
      done(true);
    }, 5000);
    child.on('error', () => {
      clearTimeout(timer);
      done(false);
    });
    child.on('close', () => {
      clearTimeout(timer);
      done(true);
    });
  });
}

export async function requireBinary(candidates: string | string[], toolTitle: string): Promise<string> {
  const found = await resolveBinary(candidates);
  if (!found) {
    throw new AppError('TOOL_UNAVAILABLE', `${toolTitle} is not available on this server right now.`);
  }
  return found;
}

export function run(
  binary: string,
  args: string[],
  options: { cwd?: string; timeoutMs?: number; input?: Buffer } = {},
): Promise<BinaryResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { cwd: options.cwd, windowsHide: true });
    const stdout: Buffer[] = [];
    let stderr = '';
    let settled = false;

    const timer = options.timeoutMs
      ? setTimeout(() => {
          if (settled) return;
          settled = true;
          child.kill('SIGKILL');
          reject(new AppError('PROCESSING_FAILED', 'Processing took too long and was stopped.'));
        }, options.timeoutMs)
      : null;

    child.stdout.on('data', (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString().slice(0, 4000);
    });
    child.on('error', (cause) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      reject(new AppError('PROCESSING_FAILED', cause.message, { cause }));
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve({ stdout: Buffer.concat(stdout), stderr, code: code ?? -1 });
    });

    if (options.input) {
      child.stdin.write(options.input);
      child.stdin.end();
    }
  });
}

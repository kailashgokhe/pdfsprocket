import { AppError, isAppError } from './errors.js';
import type { ToolRegistry } from './registry.js';
import type { JobSnapshot, ToolContext, UploadedFile } from './types.js';
import { createWorkspace, newJobId, DEFAULT_TTL_MS } from './workspace.js';

export interface EnqueueOptions {
  readonly toolId: string;
  readonly files: readonly UploadedFile[];
  readonly options: Record<string, unknown>;
}

interface InternalJob {
  jobId: string;
  toolId: string;
  state: JobSnapshot['state'];
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  error?: JobSnapshot['error'];
  result?: JobSnapshot['result'];
  files: readonly UploadedFile[];
  options: Record<string, unknown>;
}

export type JobListener = (snapshot: JobSnapshot) => void;

/**
 * In-process FIFO queue with bounded concurrency.
 * Intentionally swappable: the public surface matches a Redis-backed queue
 * (BullMQ) so Phase 2 can move this to workers without touching routes.
 */
export class JobQueue {
  readonly #jobs = new Map<string, InternalJob>();
  readonly #listeners = new Set<JobListener>();
  readonly #pending: string[] = [];
  readonly #registry: ToolRegistry;
  readonly #concurrency: number;
  readonly #ttlMs: number;
  #sweeper?: NodeJS.Timeout;
  #active = 0;

  constructor(registry: ToolRegistry, options?: { concurrency?: number; ttlMs?: number }) {
    this.#registry = registry;
    this.#concurrency = Math.max(1, options?.concurrency ?? 4);
    // Finished job records are kept in memory for the same window as their
    // result files on disk (2 hours by default), so a late poll/download still
    // resolves. After that they are evicted to bound memory on long-lived
    // processes. Active (queued/processing) jobs are never swept.
    this.#ttlMs = Math.max(0, options?.ttlMs ?? DEFAULT_TTL_MS);
    const intervalMs = Math.max(60_000, Math.min(this.#ttlMs || DEFAULT_TTL_MS, 15 * 60 * 1000));
    this.#sweeper = setInterval(() => this.sweep(), intervalMs);
    this.#sweeper.unref?.();
  }

  /**
   * Removes terminal (done/failed) jobs older than the TTL. Returns how many
   * records were removed. Active jobs and in-flight pending jobs are kept.
   * Exposed so tests (and callers) can sweep deterministically.
   */
  sweep(now = Date.now()): number {
    let removed = 0;
    for (const [jobId, job] of this.#jobs) {
      const terminal = job.state === 'done' || job.state === 'failed';
      if (!terminal) continue;
      const finishedAt = job.finishedAt ?? job.createdAt;
      if (now - finishedAt > this.#ttlMs) {
        this.#jobs.delete(jobId);
        removed += 1;
      }
    }
    return removed;
  }

  /** Number of job records currently held in memory (for monitoring/tests). */
  size(): number {
    return this.#jobs.size;
  }

  /** Stops the background sweeper. Safe to call more than once. */
  close(): void {
    if (this.#sweeper) {
      clearInterval(this.#sweeper);
      this.#sweeper = undefined;
    }
  }

  subscribe(listener: JobListener): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  enqueue(options: EnqueueOptions): string {
    const handler = this.#registry.get(options.toolId);
    this.#validate(handler.descriptor, options);

    const jobId = newJobId();
    const job: InternalJob = {
      jobId,
      toolId: options.toolId,
      state: 'queued',
      createdAt: Date.now(),
      files: options.files,
      options: options.options,
    };
    this.#jobs.set(jobId, job);
    this.#pending.push(jobId);
    queueMicrotask(() => this.#drain());
    return jobId;
  }

  snapshot(jobId: string): JobSnapshot {
    const job = this.#jobs.get(jobId);
    if (!job) {
      throw new AppError('NOT_FOUND', `Unknown job: ${jobId}`);
    }
    return this.#strip(job);
  }

  #validate(descriptor: { minFiles: number; maxFiles: number; maxBytesPerFile: number; optionsSchema?: { parse(v: unknown): unknown } }, options: EnqueueOptions): void {
    if (options.files.length < descriptor.minFiles) {
      throw new AppError('BAD_REQUEST', `This tool needs at least ${descriptor.minFiles} file(s).`);
    }
    if (options.files.length > descriptor.maxFiles) {
      throw new AppError('TOO_MANY_FILES', `This tool accepts at most ${descriptor.maxFiles} file(s).`);
    }
    for (const file of options.files) {
      if (file.bytes.byteLength > descriptor.maxBytesPerFile) {
        throw new AppError(
          'FILE_TOO_LARGE',
          `"${file.filename}" exceeds the ${Math.floor(descriptor.maxBytesPerFile / (1024 * 1024))} MB limit.`,
        );
      }
      if (file.bytes.byteLength === 0) {
        throw new AppError('BAD_REQUEST', `"${file.filename}" is empty.`);
      }
    }

    if (descriptor.optionsSchema) {
      try {
        descriptor.optionsSchema.parse(options.options);
      } catch (cause) {
        throw new AppError('VALIDATION_FAILED', 'Invalid tool options.', { cause });
      }
    }
  }

  #strip(job: InternalJob): JobSnapshot {
    return {
      jobId: job.jobId,
      toolId: job.toolId,
      state: job.state,
      createdAt: job.createdAt,
      ...(job.startedAt ? { startedAt: job.startedAt } : {}),
      ...(job.finishedAt ? { finishedAt: job.finishedAt } : {}),
      ...(job.error ? { error: job.error } : {}),
      ...(job.result ? { result: job.result } : {}),
    };
  }

  #emit(job: InternalJob): void {
    const snapshot = this.#strip(job);
    for (const listener of this.#listeners) {
      try {
        listener(snapshot);
      } catch {
        // a broken listener must never take down the queue
      }
    }
  }

  #drain(): void {
    while (this.#active < this.#concurrency && this.#pending.length > 0) {
      const jobId = this.#pending.shift();
      if (!jobId) break;
      this.#active += 1;
      void this.#run(jobId).finally(() => {
        this.#active -= 1;
        queueMicrotask(() => this.#drain());
      });
    }
  }

  async #run(jobId: string): Promise<void> {
    const job = this.#jobs.get(jobId);
    if (!job) return;

    job.state = 'processing';
    job.startedAt = Date.now();
    this.#emit(job);

    const workspace = await createWorkspace(jobId);
    try {
      const handler = this.#registry.get(job.toolId);
      const ctx: ToolContext = {
        jobId,
        toolId: job.toolId,
        files: job.files,
        options: job.options,
        workspace,
      };
      const result = await handler.run(ctx);
      await Promise.all(result.files.map((file) => workspace.write(file.filename, file.bytes)));
      job.result = {
        files: result.files.map((f) => ({
          filename: f.filename,
          contentType: f.contentType,
          size: f.bytes.byteLength,
        })),
        ...(result.warnings ? { warnings: result.warnings } : {}),
      };
      job.state = 'done';
    } catch (cause) {
      job.state = 'failed';
      job.error = isAppError(cause)
        ? { code: cause.code, message: cause.message }
        : { code: 'PROCESSING_FAILED', message: cause instanceof Error ? cause.message : 'Processing failed.' };
    } finally {
      job.finishedAt = Date.now();
      this.#emit(job);
      job.files = [];
      // Result files stay in the workspace until the TTL sweeper removes them
      // (PLAN.md §8: auto-delete 2 hours after processing).
    }
  }
}

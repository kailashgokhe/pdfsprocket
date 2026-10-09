import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  AppError,
  JobQueue,
  isAppError,
  readResult,
  startWorkspaceSweeper,
  sweepExpiredWorkspaces,
  type UploadedFile,
} from '@pdfsprocket/core';
import { buildRegistry } from './tools/index.js';
import { LIMITS, parseOptions } from './http/request.js';
import { createRateLimiter } from './http/rateLimit.js';

const PORT = Number(process.env.PORT ?? 8080);
const HOST = process.env.HOST ?? '0.0.0.0';

const here = dirname(fileURLToPath(import.meta.url));
// apps/api/dist -> apps/web/dist (built production frontend)
const WEB_DIST = resolve(here, '..', '..', 'web', 'dist');

export async function buildServer() {
  const registry = buildRegistry();
  const queue = new JobQueue(registry, { concurrency: Number(process.env.JOB_CONCURRENCY ?? 4) });
  const limiter = createRateLimiter({
    max: Number(process.env.PDFSPROCKET_RATE_MAX ?? 30),
    windowMs: Number(process.env.PDFSPROCKET_RATE_WINDOW_MS ?? 60 * 60 * 1000),
  });

  const app = Fastify({ logger: process.env.NODE_ENV !== 'test', bodyLimit: 1024 * 1024 });

  app.register(multipart, {
    limits: {
      fileSize: LIMITS.MAX_FILE_BYTES,
      files: LIMITS.MAX_FILES,
      fields: 20,
      fieldSize: 8 * 1024,
    },
  });

  if (existsSync(WEB_DIST)) {
    app.register(fastifyStatic, { root: WEB_DIST, prefix: '/' });
  }

  app.setErrorHandler((error, _request, reply) => {
    const appError = toAppError(error);
    reply.status(appError.status).send({ error: { code: appError.code, message: appError.message } });
  });

  app.get('/health', async () => ({ status: 'ok', uptime: process.uptime() }));

  app.get('/api/tools', async () => ({
    tools: registry.list().map(({ descriptor }) => ({
      id: descriptor.id,
      title: descriptor.title,
      summary: descriptor.summary,
      category: descriptor.category,
      limits: {
        minFiles: descriptor.minFiles,
        maxFiles: descriptor.maxFiles,
        maxBytesPerFile: descriptor.maxBytesPerFile,
      },
    })),
  }));

  app.post('/api/tools/:toolId/jobs', async (request, reply) => {
    const { toolId } = request.params as { toolId: string };

    const limit = limiter.check(request.ip);
    reply.header('x-ratelimit-remaining', String(limit.remaining));
    if (!limit.allowed) {
      reply.header('retry-after', String(limit.retryAfterSeconds));
      return reply.status(429).send({
        error: { code: 'RATE_LIMITED', message: `Too many requests. Try again in ${limit.retryAfterSeconds}s.` },
      });
    }

    if (!request.isMultipart()) {
      throw new AppError('BAD_REQUEST', 'Expected a multipart/form-data upload.');
    }

    const files: UploadedFile[] = [];
    let options: Record<string, unknown> = {};
    let totalBytes = 0;

    for await (const part of request.parts()) {
      if (part.type === 'file') {
        if (files.length >= LIMITS.MAX_FILES) {
          throw new AppError('TOO_MANY_FILES', `At most ${LIMITS.MAX_FILES} files per job.`);
        }
        const buffer = await part.toBuffer();
        if (part.file.truncated) {
          throw new AppError('FILE_TOO_LARGE', `"${part.filename}" exceeds the 100 MB limit.`);
        }
        totalBytes += buffer.byteLength;
        if (totalBytes > LIMITS.MAX_TOTAL_BYTES) {
          throw new AppError('FILE_TOO_LARGE', 'Combined upload exceeds the 400 MB limit.');
        }
        files.push({
          fieldName: part.fieldname,
          filename: part.filename || 'upload.bin',
          contentType: part.mimetype || 'application/octet-stream',
          bytes: new Uint8Array(buffer),
        });
      } else if (part.fieldname === 'options') {
        options = parseOptions(typeof part.value === 'string' ? part.value : undefined);
      }
    }

    const jobId = queue.enqueue({ toolId, files, options });
    return reply.status(202).send({ jobId, state: 'queued' });
  });

  app.get('/api/jobs/:jobId', async (request) => {
    const { jobId } = request.params as { jobId: string };
    return queue.snapshot(jobId);
  });

  app.get('/api/jobs/:jobId/download', async (request, reply) => {
    const { jobId } = request.params as { jobId: string };
    const index = Number((request.query as { index?: string }).index ?? '0');
    const snapshot = queue.snapshot(jobId);

    if (snapshot.state !== 'done' || !snapshot.result) {
      throw new AppError('NOT_FOUND', 'The result is not ready.');
    }

    const entry = snapshot.result.files[Math.max(0, index)];
    if (!entry) {
      throw new AppError('NOT_FOUND', 'No such output file.');
    }

    const bytes = await readResult(jobId, entry.filename);

    return reply
      .header('content-type', entry.contentType)
      .header('content-disposition', `attachment; filename="${entry.filename}"`)
      .header('content-length', String(entry.size))
      .send(bytes);
  });

  return { app, queue, registry };
}

function toAppError(cause: unknown): AppError {
  if (isAppError(cause)) return cause;
  return new AppError('BAD_REQUEST', cause instanceof Error ? cause.message : 'Request failed.', { cause });
}

async function main(): Promise<void> {
  await sweepExpiredWorkspaces();
  startWorkspaceSweeper();

  const { app } = await buildServer();
  await app.listen({ port: PORT, host: HOST });
  app.log?.info(`PDFSprocket API listening on ${HOST}:${PORT}`);
}

const entry = process.argv[1] ? pathToFileURL(process.argv[1]).href : '';
if (entry === import.meta.url) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

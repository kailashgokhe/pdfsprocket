import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import { timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  AppError,
  JobQueue,
  readResult,
  startWorkspaceSweeper,
  sweepExpiredWorkspaces,
  type UploadedFile,
} from '@pdfsprocket/core';
import { buildRegistry } from './tools/index.js';
import { availabilityFor, probeAvailabilityDeps } from './tools/availability.js';
import { LIMITS, parseOptions } from './http/request.js';
import { createRateLimiter } from './http/rateLimit.js';
import { errorHandler } from './http/errors.js';
import { createAnalyticsStore, normalizePath } from './analytics/store.js';

const PORT = Number(process.env.PORT ?? 8080);
const HOST = process.env.HOST ?? '0.0.0.0';
const SITE_ORIGIN = process.env.PDFSPROCKET_SITE_ORIGIN ?? 'https://pdfsprocket.com';
const ADSENSE_PUBLISHER_ID = (process.env.PDFSPROCKET_ADSENSE_PUBLISHER_ID ?? '').trim();
// Behind a reverse proxy / load balancer (nginx, Caddy, a cloud LB) set
// PDFSPROCKET_TRUST_PROXY=true so request.ip reflects the real client via
// X-Forwarded-For. Keep it false (safe default) when the API is exposed
// directly, otherwise clients can spoof the header. See the deploy notes.
const TRUST_PROXY = /^(1|true|yes)$/i.test((process.env.PDFSPROCKET_TRUST_PROXY ?? '').trim());

// First-party, cookieless pageview analytics. Disabled unless a token is set;
// the token is also the only credential that can read the summary.
const ANALYTICS_TOKEN = (process.env.PDFSPROCKET_ANALYTICS_TOKEN ?? '').trim();
const ANALYTICS_DIR =
  (process.env.PDFSPROCKET_ANALYTICS_DIR ?? '').trim() ||
  join(process.env.PDFSPROCKET_WORKSPACE ?? '/data/jobs', '..', 'analytics');

function analyticsOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true; // same-origin beacons may omit Origin; other checks still apply
  try {
    const parsed = new URL(origin);
    if (parsed.host === new URL(SITE_ORIGIN).host) return true;
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function tokenMatches(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

const here = dirname(fileURLToPath(import.meta.url));
// apps/api/dist -> apps/web/dist (built production frontend)
const WEB_DIST = resolve(here, '..', '..', 'web', 'dist');
const WEB_INDEX = join(WEB_DIST, 'index.html');
const WEB_404 = join(WEB_DIST, '404.html');

// Resolve a URL path to a prerendered HTML file, staying inside WEB_DIST.
function resolvePrerendered(path: string): string | null {
  const cleaned = path.replace(/\\/g, '/').replace(/\.\./g, '').replace(/^\/+/, '');
  if (cleaned.length === 0) return existsSync(WEB_INDEX) ? WEB_INDEX : null;
  // 404.html is an error document, not a real page. Never resolve it as a
  // successful route, or `/404` would answer HTTP 200 and look indexable.
  if (cleaned === '404') return null;
  const candidate = resolve(WEB_DIST, cleaned + '.html');
  if (!candidate.startsWith(WEB_DIST)) return null;
  return existsSync(candidate) ? candidate : null;
}

export async function buildServer() {
  const registry = buildRegistry();
  const availability = availabilityFor(
    registry.list().map((t) => t.descriptor.id),
    await probeAvailabilityDeps(),
  );
  const queue = new JobQueue(registry, { concurrency: Number(process.env.JOB_CONCURRENCY ?? 4) });
  const limiter = createRateLimiter({
    max: Number(process.env.PDFSPROCKET_RATE_MAX ?? 120),
    windowMs: Number(process.env.PDFSPROCKET_RATE_WINDOW_MS ?? 60 * 60 * 1000),
  });
  const analytics = ANALYTICS_TOKEN ? createAnalyticsStore({ dir: ANALYTICS_DIR, secret: ANALYTICS_TOKEN }) : null;
  // Analytics beacons are cheap; keep a high ceiling so normal browsing is never
  // limited, but a runaway script cannot fill the disk.
  const analyticsLimiter = createRateLimiter({ max: 1200, windowMs: 60 * 60 * 1000 });

  // Deployment / proxy assumptions (do NOT change without updating this note):
  // `trustProxy` follows the PDFSPROCKET_TRUST_PROXY env flag. It is off by
  // default: `request.ip` is then the direct TCP peer and X-Forwarded-For is
  // ignored, so the per-IP rate limiter keys on the immediate peer. When the
  // service sits behind a reverse proxy / load balancer (nginx, Caddy, a cloud
  // LB), set PDFSPROCKET_TRUST_PROXY=true so the limiter sees the real client
  // IP via X-Forwarded-For. Only enable it when the proxy is trusted and is
  // configured to overwrite (not append to) X-Forwarded-For, otherwise clients
  // could spoof the header. See deploy/nginx.conf and README.
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test', bodyLimit: 1024 * 1024, trustProxy: TRUST_PROXY });

  app.register(multipart, {
    limits: {
      fileSize: LIMITS.MAX_FILE_BYTES,
      files: LIMITS.MAX_FILES,
      fields: 20,
      fieldSize: 8 * 1024,
    },
  });

  // `/404` must always answer HTTP 404. Without an explicit route the static
  // wildcard serves dist/404.html with a 200 status, which misleads crawlers.
  app.get('/404', async (_request, reply) => {
    reply.header('cache-control', 'no-store');
    if (!existsSync(WEB_404)) {
      return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
    }
    return reply.status(404).type('text/html; charset=utf-8').send(readFileSync(WEB_404));
  });

  if (existsSync(WEB_DIST)) {
    app.register(fastifyStatic, { root: WEB_DIST, prefix: '/' });
  }

  app.setErrorHandler(errorHandler);

  app.get('/health', async () => ({ status: 'ok', uptime: process.uptime() }));

  // Cookieless pageview beacon. Always returns 204 so a blocked or disabled
  // tracker can never surface an error to the visitor.
  app.post('/api/analytics/collect', async (request, reply) => {
    reply.header('cache-control', 'no-store');
    if (!analytics) return reply.status(204).send();
    if (!analyticsOriginAllowed(request.headers.origin)) return reply.status(403).send();

    const limit = analyticsLimiter.check(request.ip);
    if (!limit.allowed) return reply.status(204).send();

    const body = request.body;
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return reply.status(400).send({ error: { code: 'BAD_REQUEST', message: 'Expected a JSON object.' } });
    }

    const payload = body as { path?: unknown; referrer?: unknown };
    if (!normalizePath(payload.path)) {
      return reply.status(400).send({ error: { code: 'BAD_REQUEST', message: 'Invalid page path.' } });
    }

    await analytics.collect({
      path: payload.path,
      referrer: payload.referrer,
      ip: request.ip,
      userAgent: request.headers['user-agent'] ?? '',
    });
    return reply.status(204).send();
  });

  // Private summary. Protected by the server-only analytics token.
  app.get('/api/analytics/summary', async (request, reply) => {
    reply.header('cache-control', 'no-store');
    if (!analytics) {
      return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Analytics is not configured.' } });
    }

    const authorization = request.headers.authorization ?? '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
    if (!tokenMatches(token, ANALYTICS_TOKEN)) {
      return reply.status(401).send({ error: { code: 'UNAUTHORIZED', message: 'A valid analytics token is required.' } });
    }

    const days = Number((request.query as { days?: string }).days ?? '7');
    return analytics.summary(days);
  });

  app.get('/robots.txt', async (_r, rep) => {
    rep.header('content-type', 'text/plain');
    return rep.send([
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /stats',
      'Sitemap: ' + SITE_ORIGIN + '/sitemap.xml',
      '',
    ].join('\n'));
  });

  app.get('/sitemap.xml', async (_r, rep) => {
    rep.header('content-type', 'application/xml');
    const paths = [
      '',
      'about',
      'contact',
      'privacy',
      'cookies',
      'terms',
      'disclaimer',
      'guides/compress-pdf-for-email',
      'guides/compress-pdf-under-1mb',
      'guides/merge-pdf-files',
      'guides/split-pdf-pages',
      'guides/jpg-to-pdf',
      'guides/pdf-to-jpg',
      'guides/rotate-pdf',
      'guides/protect-pdf',
      'guides/unlock-pdf',
      'guides/remove-pdf-pages',
      'guides/word-to-pdf',
      'guides/sign-pdf',
      'guides/organize-pdf-pages',
      'guides/watermark-pdf',
      'guides/excel-to-pdf',
      'guides/powerpoint-to-pdf',
      'guides/repair-pdf',
      'guides/concatenate-pdf',
      'guides/separate-pdf-pages',
      'guides/redact-pdf',
      'guides/delete-pdf-pages',
      'guides/save-pdf-as-jpg',
      ...registry
        .list()
        .filter((t) => availability[t.descriptor.id] !== false)
        .map((t) => t.descriptor.id),
    ];
    // No <lastmod>: the prerender step rewrites every page on each build, so
    // file mtimes are build times rather than genuine content modification
    // dates. Publishing those would mislead crawlers. The sitemap schema makes
    // <lastmod> optional, so omit it until a reliable per-page date exists.
    const urls = paths
      .map((p) => '<url><loc>' + SITE_ORIGIN + '/' + p + '</loc></url>')
      .join('');
    return rep.send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>');
  });

  app.get('/ads.txt', async (_r, rep) => {
    rep.header('content-type', 'text/plain');
    if (!/^pub-\d{10,}$/.test(ADSENSE_PUBLISHER_ID)) return rep.status(404).send('Not found');
    return rep.send('google.com, ' + ADSENSE_PUBLISHER_ID + ', DIRECT, f08c47fec0942fa0');
  });

  app.get('/api/tools', async () => ({
    tools: registry
      .list()
      .filter(({ descriptor }) => (availability[descriptor.id] ?? true) !== false)
      .map(({ descriptor }) => ({
      id: descriptor.id,
      title: descriptor.title,
      summary: descriptor.summary,
      category: descriptor.category,
      available: availability[descriptor.id] ?? true,
      limits: {
        minFiles: descriptor.minFiles,
        maxFiles: descriptor.maxFiles,
        maxBytesPerFile: descriptor.maxBytesPerFile,
      },
    })),
  }));

  app.post('/api/tools/:toolId/jobs', async (request, reply) => {
    const { toolId } = request.params as { toolId: string };

    // Unknown tool -> 404 (do not waste an upload parse on it).
    if (!(toolId in availability)) {
      return reply.status(404).send({
        error: { code: 'TOOL_NOT_FOUND', message: `Unknown tool: ${toolId}` },
      });
    }

    // Fail fast for tools whose optional dependencies are missing on this host,
    // before we rate-limit, parse or store the upload.
    if (availability[toolId] === false) {
      return reply.status(503).send({
        error: { code: 'TOOL_UNAVAILABLE', message: 'This tool is not available on this server right now.' },
      });
    }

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

  app.setNotFoundHandler((request, reply) => {
    const url = request.raw.url ?? '';
    const rawPath = url.split('?')[0] ?? '/';
    const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
    const isApi = path.startsWith('/api/');
    const hasExtension = /\.[a-z0-9]+$/i.test(path);
    const isGet = request.method === 'GET';
    const isHead = request.method === 'HEAD';

    if ((isGet || isHead) && !isApi && !hasExtension) {
      const prerendered = resolvePrerendered(path);
      const file = prerendered ?? (existsSync(WEB_404) ? WEB_404 : null);
      if (file) {
        reply.status(prerendered ? 200 : 404).type('text/html; charset=utf-8');
        if (isHead) {
          // No body for HEAD, but keep an accurate content-length header.
          try {
            reply.header('content-length', String(statSync(file).size));
          } catch {
            /* size unavailable */
          }
          return reply.send();
        }
        return reply.send(readFileSync(file));
      }
    }

    return reply.status(404).send({ error: { code: 'NOT_FOUND', message: `Route ${request.method}:${url} not found` } });
  });

  // Release the queue's in-memory sweeper timer when the server shuts down.
  app.addHook('onClose', async () => {
    queue.close();
  });

  return { app, queue, registry };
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

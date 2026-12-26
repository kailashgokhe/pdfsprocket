import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = resolve(here, '..');
const distDir = join(webRoot, 'dist');
const ssrEntry = join(webRoot, 'dist-ssr', 'entry-server.js');

function fail(message) {
  console.error(`[prerender] ${message}`);
  process.exit(1);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function serializeTools(tools) {
  return JSON.stringify(tools).replace(/</g, '\\u003c');
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function loadTools() {
  const registryPath = resolve(webRoot, '..', 'api', 'dist', 'tools', 'index.js');
  if (existsSync(registryPath)) {
    const mod = await import(pathToFileURL(registryPath).href);
    const registry = mod.buildRegistry();
    const ids = registry.list().map(({ descriptor }) => descriptor.id);

    // Probe optional dependencies (Ghostscript, qpdf, LibreOffice, ocrmypdf,
    // puppeteer, AI key) so the prerendered HTML hides tools this host cannot
    // actually run. Falls back to "available" if the probe module is missing.
    let availability = {};
    const availabilityPath = resolve(webRoot, '..', 'api', 'dist', 'tools', 'availability.js');
    if (existsSync(availabilityPath)) {
      const avail = await import(pathToFileURL(availabilityPath).href);
      availability = avail.availabilityFor(ids, await avail.probeAvailabilityDeps());
    }

    return registry
      .list()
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
      }))
      .filter((tool) => tool.available !== false);
  }

  const base = process.env.PDFSPROCKET_API_URL ?? 'http://127.0.0.1:8080';
  try {
    const response = await fetch(base + '/api/tools');
    if (response.ok) {
      const body = await response.json();
      if (Array.isArray(body.tools) && body.tools.length > 0) return body.tools;
    }
  } catch {
    /* fall through */
  }

  fail('Could not load the tool list. Build the API first (npm run build) or set PDFSPROCKET_API_URL to a running server.');
}

if (!existsSync(ssrEntry)) fail(`SSR bundle missing at ${ssrEntry}. Run: vite build --ssr src/entry-server.tsx --outDir dist-ssr`);
if (!existsSync(join(distDir, 'index.html'))) fail('Client build missing (apps/web/dist/index.html). Run vite build first.');

const { render, headFor, routes, origin, siteName } = await import(pathToFileURL(ssrEntry).href);

const tools = await loadTools();
if (tools.length === 0) fail('Tool list is empty; refusing to prerender an empty site.');

const originValue = origin();
if (/localhost|127\.0\.0\.1/i.test(originValue)) fail(`Refusing to prerender with a local origin: ${originValue}`);

const template = readFileSync(join(distDir, 'index.html'), 'utf8');
const moduleScripts = template.match(/<script\b[^>]*\btype="module"[^>]*><\/script>/g) ?? [];
const styleLinks = template.match(/<link\b[^>]*\brel="stylesheet"[^>]*>/g) ?? [];
if (moduleScripts.length === 0) fail('No module script found in the built index.html; aborting.');

const toolsJson = serializeTools(tools);

function page(path, head, body) {
  const jsonLd = JSON.stringify(head.jsonLd).replace(/</g, '\\u003c');
  const headTags = [
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '<meta name="theme-color" content="#e5322d" />',
    '<meta name="msvalidate.01" content="C9069D1ED28CA9640B61CD0EF072006E" />',
    '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />',
    `<title>${escapeText(head.title)}</title>`,
    `<meta name="description" content="${escapeAttr(head.description)}" />`,
    `<meta name="robots" content="${escapeAttr(head.robots)}" />`,
    `<link rel="canonical" href="${escapeAttr(head.canonical)}" />`,
    `<meta property="og:site_name" content="${escapeAttr(siteName())}" />`,
    `<meta property="og:title" content="${escapeAttr(head.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(head.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${escapeAttr(head.canonical)}" />`,
    `<meta property="og:image" content="${escapeAttr(originValue + '/og-image.png')}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="PDFSprocket - free PDF and image tools" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeAttr(head.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(head.description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(originValue + '/og-image.png')}" />`,
    `<script type="application/ld+json" id="pdfsprocket-jsonld">${jsonLd}</script>`,
    ...styleLinks,
    ...moduleScripts,
  ].join('\n    ');

  return `<!doctype html>
<html lang="en">
  <head>
    ${headTags}
  </head>
  <body>
    <div id="root">${body}</div>
    <script id="pdfsprocket-tools" type="application/json">${toolsJson}</script>
    <noscript>
      <p style="font-family: sans-serif; padding: 2rem; text-align: center">
        PDFSprocket needs JavaScript enabled to run its tools.
      </p>
    </noscript>
  </body>
</html>
`;
}

function writeFile(relative, html) {
  const target = join(distDir, relative);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html, 'utf8');
}

const generated = [];
for (const path of routes(tools)) {
  const head = headFor(path, tools);
  const body = render(path, tools);
  const relative = path === '/' ? 'index.html' : `${path.replace(/^\//, '')}.html`;
  writeFile(relative, page(path, head, body));
  generated.push({ path, file: relative, title: head.title });
}

// The 404 document is served for any missing URL. Point its canonical at
// itself rather than the homepage, so a missing page never asks search engines
// to treat it as a duplicate of the home page.
const notFoundHead = {
  title: `Page not found | ${siteName()}`,
  description: 'The page you requested could not be found. Return to PDFSprocket to use the free PDF and image tools.',
  canonical: originValue + '/404',
  robots: 'noindex, follow',
  jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Page not found', url: originValue + '/404' },
};
writeFile('404.html', page('/404', notFoundHead, render('/404', tools)));

console.log(`[prerender] origin: ${originValue}`);
console.log(`[prerender] tools: ${tools.length}`);
console.log(`[prerender] pages generated: ${generated.length} + 404.html`);
for (const item of generated) console.log(`  - ${item.path} -> ${item.file}`);

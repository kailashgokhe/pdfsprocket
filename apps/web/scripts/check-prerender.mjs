import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = resolve(here, '..');
const distDir = join(webRoot, 'dist');
const ssrEntry = join(webRoot, 'dist-ssr', 'entry-server.js');

const failures = [];
const checks = { pages: 0, assertions: 0 };

function assert(condition, message) {
  checks.assertions += 1;
  if (!condition) failures.push(message);
}

async function loadTools() {
  const registryPath = resolve(webRoot, '..', 'api', 'dist', 'tools', 'index.js');
  if (existsSync(registryPath)) {
    const mod = await import(pathToFileURL(registryPath).href);
    const registry = mod.buildRegistry();
    const ids = registry.list().map(({ descriptor }) => descriptor.id);

    // Match prerender.mjs: probe optional dependencies so availability and
    // resulting SEO/schema are identical to the generated HTML.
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
        limits: { minFiles: descriptor.minFiles, maxFiles: descriptor.maxFiles, maxBytesPerFile: descriptor.maxBytesPerFile },
      }))
      .filter((tool) => tool.available !== false);
  }
  const base = process.env.PDFSPROCKET_API_URL ?? 'http://127.0.0.1:8080';
  const response = await fetch(base + '/api/tools');
  if (!response.ok) throw new Error('cannot load tools');
  return (await response.json()).tools;
}

function fileForPath(path) {
  return path === '/' ? join(distDir, 'index.html') : join(distDir, path.replace(/^\//, '') + '.html');
}

function extract(html, pattern) {
  const match = html.match(pattern);
  return match ? match[1] : null;
}

function escapeText(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function rootHtml(html) {
  const open = '<div id="root">';
  const start = html.indexOf(open);
  const end = html.indexOf('<script id="pdfsprocket-tools"');
  if (start === -1 || end === -1 || end < start) return null;
  return html.slice(start + open.length, end).replace(/<\/div>\s*$/, '').trim();
}

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return (value >>> 0).toString(16);
}

if (!existsSync(ssrEntry)) {
  console.error(`[check-prerender] Missing SSR bundle at ${ssrEntry}. Run the web build first.`);
  process.exit(1);
}
if (!existsSync(join(distDir, 'index.html'))) {
  console.error('[check-prerender] Missing apps/web/dist. Run the web build first.');
  process.exit(1);
}

const { headFor, routes, origin } = await import(pathToFileURL(ssrEntry).href);
const tools = await loadTools();
const originValue = origin();
const paths = routes(tools);

const titles = new Map();
const descriptions = new Map();
const bodys = new Map();

for (const path of paths) {
  const file = fileForPath(path);
  if (!existsSync(file)) {
    assert(false, `missing prerendered file for ${path} (${file})`);
    continue;
  }
  checks.pages += 1;
  const html = readFileSync(file, 'utf8');
  const head = headFor(path, tools);

  assert(html.startsWith('<!doctype html>'), `${path}: missing doctype`);
  assert(html.includes(`<title>${escapeText(head.title)}</title>`), `${path}: title mismatch/literal escape`);
  assert(html.includes(`rel="canonical" href="${head.canonical}"`), `${path}: canonical mismatch (expected ${head.canonical})`);
  assert(html.includes('name="description"'), `${path}: missing meta description`);
  assert(html.includes(`name="robots" content="${head.robots}"`), `${path}: robots meta mismatch`);
  assert(html.includes('application/ld+json'), `${path}: missing JSON-LD`);
  assert(
    (html.match(/<script type="application\/ld\+json"/g) ?? []).length === 1,
    `${path}: expected exactly one JSON-LD script block`,
  );
  assert(html.includes('id="pdfsprocket-jsonld"'), `${path}: JSON-LD block must be updatable by the client`);
  assert(html.includes('id="pdfsprocket-tools"'), `${path}: missing embedded tools JSON`);
  assert(html.includes('type="module"'), `${path}: missing client module script`);

  const root = rootHtml(html);
  assert(Boolean(root) && root.length > 800, `${path}: rendered body looks empty (${root ? root.length : 0} chars)`);
  assert(root !== null && root.includes('<h1'), `${path}: rendered body is missing an <h1>`);
  assert(
    root !== null && (root.match(/<h1\b/g) ?? []).length === 1,
    `${path}: rendered body must contain exactly one <h1>`,
  );

  const toolForPage = tools.find((tool) => '/' + tool.id === path);
  const expectedHeading = path === '/'
    ? 'Every PDF tool you need'
    : toolForPage?.title ?? head.title.replace(/ \| PDFSprocket$/, '');
  if (path !== '/') {
    assert(root !== null && root.includes(expectedHeading), `${path}: rendered body does not contain its heading "${expectedHeading}"`);
  }

  assert(!/localhost|127\.0\.0\.1/i.test(html), `${path}: HTML contains a localhost/127.0.0.1 reference`);
  assert(!/PDFSPROCKET_AI_(KEY|BASE_URL)/.test(html), `${path}: HTML leaks an AI env variable name`);

  const toolsJson = extract(html, /<script id="pdfsprocket-tools" type="application\/json">([\s\S]*?)<\/script>/);
  try {
    const parsed = JSON.parse(toolsJson ?? 'null');
    assert(Array.isArray(parsed) && parsed.length === tools.length, `${path}: embedded tools JSON invalid or wrong length`);
  } catch {
    assert(false, `${path}: embedded tools JSON does not parse`);
  }

  const ldJson = extract(html, /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
  let ldData = null;
  try {
    ldData = JSON.parse(ldJson ?? 'null');
  } catch {
    assert(false, `${path}: JSON-LD does not parse`);
  }

  if (toolForPage?.available === false) {
    assert(head.robots.includes('noindex'), `${path}: unavailable tool must not be indexable`);
    const schemaText = JSON.stringify(ldData);
    assert(!schemaText.includes('"SoftwareApplication"'), `${path}: unavailable tool must not emit SoftwareApplication schema`);
    assert(!schemaText.includes('"Offer"'), `${path}: unavailable tool must not emit an Offer claim`);
    assert(!schemaText.includes('"FAQPage"'), `${path}: unavailable tool must not emit FAQPage schema`);
    assert(schemaText.includes('"WebPage"'), `${path}: unavailable tool must keep WebPage schema`);
    assert(schemaText.includes('"BreadcrumbList"'), `${path}: unavailable tool must keep BreadcrumbList schema`);
  }

  assert(!titles.has(head.title) || titles.get(head.title) === path, `${path}: duplicate <title> also used by ${titles.get(head.title)}`);
  titles.set(head.title, path);

  assert(
    !descriptions.has(head.description) || descriptions.get(head.description) === path,
    `${path}: duplicate meta description also used by ${descriptions.get(head.description)}`,
  );
  descriptions.set(head.description, path);

  if (root) {
    const fingerprint = hash(root);
    assert(!bodys.has(fingerprint) || bodys.get(fingerprint) === path, `${path}: rendered body duplicates ${bodys.get(fingerprint)}`);
    bodys.set(fingerprint, path);
  }
}

// 404 page
const notFoundFile = join(distDir, '404.html');
assert(existsSync(notFoundFile), '404.html is missing');
if (existsSync(notFoundFile)) {
  const html = readFileSync(notFoundFile, 'utf8');
  assert(html.includes('name="robots" content="noindex, follow"'), '404.html: must be noindex');
  assert(!html.includes('id="root"></div>'), '404.html: rendered body is empty');
  assert(
    html.includes(`rel="canonical" href="${originValue}/404"`),
    '404.html: canonical must point at /404, not the homepage',
  );
  assert(!html.includes(`rel="canonical" href="${originValue}/"`), '404.html: must not canonicalise to the homepage');
  assert(html.includes('href="/compress-pdf"'), '404.html: missing helpful tool links');
  assert(html.includes('href="/#tools"'), '404.html: missing all-tools link');
}

// Production builds must not ship source maps: they expose the full original
// source and this origin serves `dist/` publicly. Enforced here (not only in
// vite.config.ts) so a clean build is verified against the actual output.
function collectFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, out);
    else out.push(full);
  }
  return out;
}

const mapFiles = collectFiles(distDir).filter((file) => file.endsWith('.map'));
assert(
  mapFiles.length === 0,
  `dist ships ${mapFiles.length} source map file(s): ${mapFiles.map((f) => f.replace(distDir, '')).join(', ')}`,
);

// Broken-link guard: every internal href in the generated HTML must resolve to
// a real file in dist/ (a prerendered page or an asset). External, hash-only,
// mailto: and data: links are ignored.
function internalTarget(href) {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean.startsWith('/') || clean.startsWith('//')) return null;
  if (clean === '/' || clean === '') return join(distDir, 'index.html');
  const rel = clean.replace(/^\//, '');
  const last = rel.split('/').pop() ?? '';
  return last.includes('.') ? join(distDir, rel) : join(distDir, rel + '.html');
}

let linkCount = 0;
for (const file of [...paths.map(fileForPath), join(distDir, '404.html')]) {
  if (!existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    const href = match[1];
    if (/^(https?:|mailto:|tel:|data:|#|\/\/)/.test(href)) continue;
    const target = internalTarget(href);
    if (!target) continue;
    linkCount += 1;
    assert(existsSync(target), `${file.replace(distDir, '')}: broken internal link "${href}"`);
  }
}

console.log(`[check-prerender] origin: ${originValue}`);
console.log(`[check-prerender] pages checked: ${checks.pages}/${paths.length} (+404)`);
console.log(`[check-prerender] source maps in dist: ${mapFiles.length}`);
console.log(`[check-prerender] internal links checked: ${linkCount}`);
console.log(`[check-prerender] assertions: ${checks.assertions}, failures: ${failures.length}`);

if (failures.length > 0) {
  for (const failure of failures) console.error(`  FAIL ${failure}`);
  process.exit(1);
}
console.log('[check-prerender] OK');

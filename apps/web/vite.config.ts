import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const API_TARGET = process.env.PDFSPROCKET_API_URL ?? 'http://127.0.0.1:8080';

const SITE_ORIGIN =
  process.env.PDFSPROCKET_SITE_ORIGIN ??
  process.env.VITE_SITE_ORIGIN ??
  'https://pdfsprocket.com';

const here = dirname(fileURLToPath(import.meta.url));
const distDir = join(here, 'dist');

// Optional founder photo for the About page. If a file named `founder.jpg`
// (or .jpeg/.png/.webp) is placed in apps/web/public/, it is shown on the About
// page automatically on the next build; otherwise a neutral "KG" monogram is
// rendered. No photo is bundled by default.
const FOUNDER_PHOTO_FILES = ['founder.jpg', 'founder.jpeg', 'founder.png', 'founder.webp'];
const founderPhoto = FOUNDER_PHOTO_FILES.find((file) => existsSync(join(here, 'public', file)));

// Serves the prerendered "<route>.html" files during `vite preview`, so the
// local preview matches what the API server does in production.
function prerenderedHtmlMiddleware() {
  return (req: { method?: string; url?: string }, res: { setHeader(k: string, v: string): void; end(b: unknown): void }, next: () => void) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const path = ((req.url ?? '/').split('?')[0] ?? '/').replace(/\/+$/, '') || '/';
    if (path === '/' || path.includes('.')) return next();
    const file = join(distDir, path.replace(/^\//, '') + '.html');
    if (existsSync(file)) {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(readFileSync(file));
      return;
    }
    next();
  };
}

export default defineConfig({
  plugins: [react()],
  define: {
    __SITE_ORIGIN__: JSON.stringify(SITE_ORIGIN),
    __FOUNDER_PHOTO__: JSON.stringify(founderPhoto ? `/${founderPhoto}` : ''),
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      '/health': { target: API_TARGET, changeOrigin: true },
    },
  },
  preview: {
    port: 4173,
    configurePreviewServer(server) {
      server.middlewares.use(prerenderedHtmlMiddleware());
    },
  },
  build: {
    outDir: 'dist',
    // Production builds must NOT emit source maps: they contain the full
    // original source and are served publicly from this origin. The dev
    // server (`vite dev`) generates its own inline maps, so local debugging
    // is unaffected. See apps/web/scripts/check-prerender.mjs, which fails the
    // build if any `.map` file ends up in `dist/`.
    sourcemap: false,
  },
});

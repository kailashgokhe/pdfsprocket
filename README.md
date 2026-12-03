# PDFSprocket

Free, privacy-first PDF and image tools. A single Node service serves both the
prerendered React site and the JSON API on one port. Uploads are processed in
isolated workspaces and deleted automatically after two hours.

**Live site:** [pdfsprocket.com](https://pdfsprocket.com) · popular:
[Compress PDF online free](https://pdfsprocket.com/compress-pdf),
[Merge PDF](https://pdfsprocket.com/merge-pdf), and
[Split PDF](https://pdfsprocket.com/split-pdf). Guides:
[Compress PDF for email](https://pdfsprocket.com/guides/compress-pdf-for-email) ·
[Compress PDF under 1 MB](https://pdfsprocket.com/guides/compress-pdf-under-1mb).

- **Site + API:** `apps/web` (React + Vite, prerendered to static HTML) and
  `apps/api` (Fastify).
- **Shared logic:** `packages/core` (job queue, workspace/limits, errors).
- **Tools:** 35 total. Tools that need optional native binaries (Ghostscript,
  qpdf, LibreOffice, ocrmypdf, Puppeteer) or an AI key are automatically
  **hidden/disabled** on hosts where those dependencies are missing — a broken
  tool is never shown as if it worked.

## Requirements

- Node.js **22+** (see `.nvmrc`).
- Optional native binaries for the heavier tools (all optional — the app runs
  fine without them, it just hides those tools):
  - `ghostscript` — Compress PDF, PDF to JPG/PDF-A, Redact, PDF to Markdown, Compare
  - `qpdf` — Repair / Protect / Unlock PDF
  - `libreoffice` (headless) — Word / Excel / PowerPoint to PDF
  - `ocrmypdf` + `tesseract` — OCR PDF
  - `puppeteer` + Chromium — HTML to PDF (see the `Dockerfile` note)
- An AI-compatible endpoint + key for the AI tools (AI PDF Summarizer, Translate PDF).

## Local development

```bash
npm ci
npm run dev:api      # Fastify on http://127.0.0.1:8080 (serves built site if present)
npm run dev:web      # Vite dev server on http://127.0.0.1:5173 (proxies /api)
```

## Build and run (production)

```bash
npm ci
# Bake the real domain into canonical URLs, sitemap and OG tags:
PDFSPROCKET_SITE_ORIGIN=https://your-domain.com \
VITE_SITE_ORIGIN=https://your-domain.com \
npm run build
npm run start:api    # node apps/api/dist/index.js
```

The build runs `tsc -b`, then the web build: client bundle → SSR bundle →
prerender all routes → `check-prerender` guard. It writes
`apps/web/dist/*.html` and refuses to prerender with a `localhost` origin.

## Configuration

Copy `.env.example` to `.env` and fill in real values. The important ones:

| Variable | Purpose |
| --- | --- |
| `PORT`, `HOST` | Bind address (default `8080` / `0.0.0.0`). |
| `NODE_ENV` | `production` enables request logging. |
| `PDFSPROCKET_SITE_ORIGIN` / `VITE_SITE_ORIGIN` | Public HTTPS origin for canonical/sitemap/OG. Rebuild after changing. |
| `PDFSPROCKET_WORKSPACE` | Absolute writable dir for job files (default `<cwd>/runtime/jobs`). |
| `PDFSPROCKET_RATE_MAX`, `PDFSPROCKET_RATE_WINDOW_MS` | Per-IP job-creation limit (default 120/hour). |
| `PDFSPROCKET_TRUST_PROXY` | `true` behind a trusted reverse proxy so rate limiting sees real client IPs. |
| `PDFSPROCKET_ANALYTICS_TOKEN` | Server-only secret that turns on first-party cookieless pageviews and the private `/stats` dashboard. Empty = analytics off. |
| `PDFSPROCKET_ANALYTICS_DIR` | Directory for monthly analytics `.jsonl` files (default `../analytics` next to the job workspace). |
| `PDFSPROCKET_ADSENSE_PUBLISHER_ID` | Server-side `pub-…` id, powers `/ads.txt` (404 when unset). |
| `VITE_ADSENSE_PUBLISHER_ID`, `VITE_ADSENSE_SLOT_ID`, `VITE_GA_MEASUREMENT_ID` | Public ad/analytics ids; all consent-gated, ads/GA stay off until set **and** accepted. |
| `VITE_CONTACT_EMAIL` | Public contact email shown on `/contact`; empty uses the built-in default address. |
| `PDFSPROCKET_AI_BASE_URL`, `PDFSPROCKET_AI_KEY`, `PDFSPROCKET_AI_MODEL` | AI tools. No key ⇒ tools disabled. Secrets are server-only, never sent to the browser. |

Never put a secret in a `VITE_*` variable: those are compiled into the public bundle.

## Deploy with Docker (recommended)

For production use the ready-made Caddy + Compose stack in **`deploy/`** — it
terminates HTTPS automatically and is configured for `https://pdfsprocket.com`.
Full VPS/DNS/SSL walkthrough: **`deploy/DEPLOY.md`**.

```bash
cd deploy
# Optional: create .env here for AI keys / ad IDs (gitignored).
docker compose config >/dev/null && echo "compose OK"
docker compose up -d --build
docker compose logs -f web
```

Only ports `80` and `443` are published; the app stays internal on `8080`.
The image installs Ghostscript, qpdf, LibreOffice, ocrmypdf/tesseract so those
tools become available automatically. Job files live in the `pdfsprocket-data`
volume; Caddy certificates live in `caddy-data`.

To build/run the image manually (no reverse proxy):

```bash
docker build \
  --build-arg PDFSPROCKET_SITE_ORIGIN=https://pdfsprocket.com \
  --build-arg VITE_SITE_ORIGIN=https://pdfsprocket.com \
  --build-arg VITE_CONTACT_EMAIL=gokhekailash@gmail.com \
  -t pdfsprocket .

docker run -d --name pdfsprocket -p 8080:8080 \
  -e PDFSPROCKET_SITE_ORIGIN=https://pdfsprocket.com \
  -e PDFSPROCKET_TRUST_PROXY=true \
  -v pdfsprocket-data:/data/jobs \
  pdfsprocket
```

### Reverse proxy (nginx alternative)

`deploy/Caddyfile` is the primary setup. If you prefer nginx + certbot, use
`deploy/nginx.conf` instead. Three settings are **critical** and easy to forget:

- `client_max_body_size` ≥ `420m` (default 1 MB would reject every upload).
- `proxy_read_timeout` / `proxy_send_timeout` ≥ `600s` (OCR/office jobs are slow).
- `proxy_set_header X-Forwarded-For $remote_addr` (overwrite) + run the app with
  `PDFSPROCKET_TRUST_PROXY=true`.

## Pre-launch checklist

1. Follow `deploy/DEPLOY.md`; commit/back up before deploying (`git status` should be clean).
2. Set a real `PDFSPROCKET_SITE_ORIGIN` / `VITE_SITE_ORIGIN`, then **rebuild**.
3. The contact email is baked into the build; override `VITE_CONTACT_EMAIL` only if you want a different public address.
4. Install the tool binaries, or let the app hide those tools.
5. If behind a proxy: `client_max_body_size`, long timeouts, and `PDFSPROCKET_TRUST_PROXY=true`.
6. `npm test` (core + api) and `npm run build` must pass.
7. Verify in a browser: DevTools console has no errors/hydration warnings, and
   `/founder.jpg`, `/og-image.png`, `/apple-touch-icon.png` return 200.
8. Add the site to Google Search Console (DNS TXT or HTML-file verification),
   submit `/sitemap.xml`, and keep the verification token/filename in place.
9. No indexing/ranking is guaranteed — Search Console only reports back what
   Google does.

## Health

`GET /health` returns `{ status: "ok", uptime }` — use it for liveness checks.

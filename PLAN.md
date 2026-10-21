# PDF Tools Platform — Scope, Stack & Roadmap

**Goal:** Income-generating PDF web app with full tool parity to iLovePDF-class products, running at near-zero lifetime cost, with zero copyright/trademark risk.

**Status:** Plan only. No code yet.

---

## 1. Legal Safety Framework (read first)

| Item | Decision |
|---|---|
| Brand name | **"iLovePDF" style names are BLOCKED.** See §1.1 |
| Oracle Cloud | **Confirmed** — always-free ARM primary |
| AI tools | **Confirmed** — include, credit-metered (§6) |
| Desktop app | **Conditional** — Phase 6, only if users demand it |
| Logo / illustrations | Draw or generate original. Never trace iLovePDF assets |
| Copy / microcopy | Write fresh SEO copy. Do not paraphrase their text |
| Design | Own layout system. Do not replicate their grid/visuals |
| Tool names | "Merge PDF", "Split PDF" etc. are generic/descriptive — safe to use |
| Source code | 100% your own + open-source libraries |
| Fonts | SIL OFL fonts (Inter, Roboto) — free commercial use |
| Images/illustrations | Original SVG, unDraw, or licensed stock |

**Also required before launch:** Privacy Policy, Terms of Service, Cookie Policy, GDPR-aligned data-deletion path, physical address/contact (many AdSense approval requirements).

### 1.1 Brand Name — "i love my pdf" is a NO

Decision: **rejected.** (Evidence below.)

**Selected name: `PDFSprocket`** — shortlisted alternatives: `PDFCask`, `PDFMoss`.

| Evidence | Detail |
|---|---|
| Registered mark | **ILOVEPDF** — US Reg. #5917658, filed 2018, registered 26 Nov 2019, Int'l Class 42 |
| Owner | ILOVEPDF, S.L. (Barcelona) — same company, also owns ILOVEIMG and ILOVE SIGN filings |
| Goods/services | *"Providing a website featuring technology that enables users to edit PDF files"* — **identical to what you're building** |
| Their trademark clause | Their ToS explicitly claims `iLovePDF`, `iLoveIMG`, `iLoveSign`, `iLoveAPI` **and** figurative marks `I♥PDF`, `I♥IMG`, `I♥SIGN`, `I♥API` |
| Likelihood of confusion | "I love my pdf" vs "I love pdf" — same construction, same class, same service. Textbook confusing similarity |

**Why it fails:** trademark law (Lanham Act §2(d) US, Art. 8(1)(b) EUTM EU) rejects marks likely to cause confusion with an earlier mark. USPTO and EUIPO would both refuse — before you spent any money. ILOVEPDF, S.L. is an active, well-resourced registrant.

**Practical problem too:** a mutated copy of the incumbent's name has zero distinctiveness. You'd rank against iLovePDF for every head term you can't win, and every backlink you earn leaks brand awareness to them. Full legal risk, zero brand equity.

#### Shortlist — all contain "PDF", all distinct from iLovePDF

| Name | Domain status (NS lookup) | Trademark check | Verdict |
|---|---|---|---|
| **PDFSprocket** | `.com` `.in` `.app` — no DNS records | No conflicting mark found | **Recommended** |
| **PDFCask** | `.com` `.in` `.app` — no DNS records | No conflicting mark found | Backup |
| **PDFMoss** | `.com` `.in` `.app` — no DNS records | No conflicting mark found | Backup — very short |

**Rejected during search:**

| Name | Reason |
|---|---|
| `I love my pdf` | ILOVEPDF Class 42 conflict |
| `PDFBolt` | Live product at pdfbolt.com (PDF generation API, PDF Association member) |
| `PDFLoom` | Live product at pdfloom.app + pdfloom.vercel.app |
| `PDFVellum` / `Vellum` | Crowded: vellumpdf.ch, vellum.pub, vellum.ai, vellumdoc.com |
| `PDFStacker` / `PDFly` / `StackPDF` | Live products: pdfstacker.com, pdflyhq.com, stackpdf |
| `PDFAnvil`, `PDFQuarry`, `PDFQuill`, `Quillo` | `.com` taken |
| `myPDF` | `.com` taken (Afternic resale); 4+ live products use the name (gomypdf.com, mypdf.bh, my-pdf.net, mypdf Lite); generic "my"+format = unprotectable |
| `DocForge`, `PDFDeck`, `PDFCraft`, `PDFKit`, `MergeKit`, `PDFMint`, `PDFPilot`, `PDFStack`, `PDFOwl` | `.com` taken |

#### Meaning of the recommended name
A **sprocket** is the perforated-gear that advances paper through a machine — a document-engineering metaphor, industry-adjacent, easy to say, easy to spell, and it isn't a description (so it's inherently distinctive and registrable, unlike "PDF Tools" which would fail a distinctiveness test).

**Caveat before purchase:** NS lookup only proves the domain isn't in active use — a domain can be registered-but-dormant with no DNS. Confirm at the registrar before buying, and run the final check on USPTO TESS + EUIPO eSearch + IP India.

---

## 2. Technology Stack — Minimum Lifetime Cost

### Hosting: Oracle Cloud Always Free (primary) — **CONFIRMED**
- 4× ARM Ampere A1 cores, 24 GB RAM, 200 GB block storage, ~10 TB/mo egress
- **₹0/month, indefinitely.** Armored by capacity risk (capacity often unavailable in new accounts) — mitigation: retry signup, or use a free-micro VM as a temporary fallback.

### Hosting fallback: Hetzner CX22
- 2 vCPU, 4 GB RAM, ~€3.79/month (~₹350). Most reliable low-cost option. Use only if Oracle capacity never materializes.

### Infrastructure

| Layer | Choice | Monthly cost |
|---|---|---|
| Frontend hosting | Cloudflare Pages | ₹0 |
| CDN + DNS + TLS | Cloudflare | ₹0 |
| Backend/API | Node.js on the single VM | ₹0 (included) |
| HTTPS | Caddy (auto-TLS) | ₹0 |
| Queue | Redis + BullMQ (self-hosted on same box) | ₹0 |
| Object storage | Cloudflare R2 | ₹0 up to 10 GB |
| Transactional email | Brevo | ₹0 up to 300/day |
| Login/auth | Self-hosted (JWT + argon2) — **not** Auth0/Clerk | ₹0 |
| Payments | Stripe | ~2% + ₹20/txn only on revenue |
| **Domain** (.com) | — | ~₹75–900/yr |
| **Total (Oracle path)** | | **₹75–900/yr ≈ ₹75/month** |
| **Total (Hetzner fallback)** | | **₹75–425/month** |

### Why not Vercel/Render/Railway free tiers
They sleep, cap hours, and get killed on usage spikes. PDF compression is CPU-heavy — a free tier will throttle exactly when you get traffic. One small always-on box is cheaper and more predictable.

---

## 3. Application Stack

| Layer | Library | License |
|---|---|---|
| Frontend | Next.js 15 (static export) + React 19 + Tailwind CSS | MIT |
| Backend | Node.js + Fastify (or Express) | MIT |
| PDF manipulation | `pdf-lib`, `pdf-merger-js`, `@cantoo/pdf-lib` | MIT |
| PDF render | `pdfjs-dist` + `node-canvas` | Apache/MIT |
| Compression / PDF-A | Ghostscript (`gs`) | GPL — invoke as CLI, do not embed |
| Repair / encrypt / unlock | `qpdf` | Apache |
| OCR | `Tesseract.js` (JS) or `ocrmypdf` + `tesseract` (Python, better quality) | Apache |
| Office → PDF | LibreOffice headless (`soffice --convert-to pdf`) | MPL |
| HTML → PDF | Playwright (headless Chromium) | Apache |
| JPG → PDF | `img2pdf` (lossless passthrough) or pdf-lib | BSD |
| PDF → Markdown | `pdf2md-js` or `pdftohtml` + heuristics | MIT |
| Validation | Zod | MIT |

All open-source. No paid SDKs.

---

## 4. Full Tool Inventory & Implementation Mapping

### Group A — Organize
| # | Tool | Implementation | Difficulty |
|---|---|---|---|
| 1 | Merge PDF | `pdf-merger-js` / pdf-lib | Easy |
| 2 | Split PDF (ranges, every-N, by bookmarks) | pdf-lib page extraction | Easy |
| 3 | Remove pages | pdf-lib | Easy |
| 4 | Extract pages | pdf-lib | Easy |
| 5 | Organize / reorder / rotate | pdf-lib | Easy |

### Group B — Optimize
| # | Tool | Implementation | Difficulty |
|---|---|---|---|
| 6 | Compress PDF (3 quality levels) | Ghostscript `-dPDFSETTINGS` | Easy |
| 7 | Repair PDF | qpdf + Ghostscript re-write | Medium |
| 8 | OCR PDF (searchable output) | ocrmypdf / Tesseract.js | Medium |

### Group C — Convert to PDF
| # | Tool | Implementation | Difficulty |
|---|---|---|---|
| 9 | JPG → PDF (orientation, margins, page-size) | img2pdf | Easy |
| 10 | Word → PDF | LibreOffice headless | Medium |
| 11 | PowerPoint → PDF | LibreOffice headless | Medium |
| 12 | Excel → PDF | LibreOffice headless | Medium |
| 13 | HTML → PDF | Playwright `page.pdf()` | Medium |

### Group D — Convert from PDF
| # | Tool | Implementation | Difficulty |
|---|---|---|---|
| 14 | PDF → JPG (DPI + page range) | pdfjs-dist + node-canvas | Easy |
| 15 | PDF → Word | `pdf2docx` (Python service) | **Hard** |
| 16 | PDF → PowerPoint | extract text/image per page → `python-pptx` | Hard |
| 17 | PDF → Excel (table extraction) | pdfplumber / Camelot → openpyxl | Hard |
| 18 | PDF → PDF/A (archival) | Ghostscript + `PDFA_def.ps` | Medium |
| 19 | PDF → Markdown | pdf2md-js + layout heuristics | Medium |

### Group E — Edit
| # | Tool | Implementation | Difficulty |
|---|---|---|---|
| 20 | Edit PDF (text, image, shapes, freehand) | pdf-lib overlay + canvas annotator | Medium |
| 21 | Rotate PDF | pdf-lib | Easy |
| 22 | Add page numbers | pdf-lib + `@pdf-lib/fontkit` | Medium |
| 23 | Watermark (text/image, opacity, tiling) | pdf-lib | Medium |
| 24 | Crop PDF | pdf-lib `CropBox` | Easy |

### Group F — Security & Legal
| # | Tool | Implementation | Difficulty |
|---|---|---|---|
| 25 | Protect PDF (AES-256, owner/user passwords) | qpdf `--encrypt` | Medium |
| 26 | Unlock PDF | qpdf `--decrypt` (password only; no cracking) | Easy |
| 27 | Redact PDF (true redaction) | rasterize region + strip underlying text | Medium |
| 28 | Compare PDF | pdfjs render both → pixel diff + text diff | Hard |
| 29 | PDF Forms (detect, fill, flatten) | pdfjs AcroForm + pdf-lib | Medium |
| 30 | Sign PDF (draw + typed + request signature) | canvas → embed; audit trail for IT Act/ESIGN | Hard |

### Group G — Capture & AI
| # | Tool | Implementation | Difficulty |
|---|---|---|---|
| 31 | Scan to PDF | browser `getUserMedia` multi-page capture | Medium |
| 32 | AI Summarizer | LLM API on extracted text | Medium (₹ cost per job) |
| 33 | Translate PDF | LLM API, layout-preserving | Hard (₹ cost per job) |
| 34 | Workflows (chain tools) | BullMQ job graph builder | Hard |

**Total: 34 tools.**

### AI economics (decision: **include**)
AI is the only tool group that costs you money *per use*. Design it so it never becomes a loss-leader hole:

| Item | Plan |
|---|---|
| Model | Cheap tier LLM (Haiku / Flash class) — not frontier models |
| Per-job cost | ~₹0.05–₹0.50 per document |
| Free tier | **5 AI credits/month per user**, no card required |
| Paid tier | 2,000 credits in Premium (mirrors iLovePDF's own plan) |
| Metering | Redis credit counter, decremented server-side — never trust client |
| Abuse control | Auth required (unlike the free non-AI tools), rate limit by account + IP |
| Fallback | If credits exhausted → upsell, not error |

Cheap tools are free & anonymous (drives SEO + traffic). AI requires login (drives registration → conversion funnel). This split is intentional.

**Desktop app: conditional (Phase 6).** Not in Phase 0–5. Trigger to build it: users repeatedly ask for offline/heavy processing, or you need the trust angle ("your files never leave your device") to win business customers. Tech choice when triggered: **Tauri** (Rust, ~10 MB binaries, shares the Node/JS tool code) over Electron (~150 MB) or Qt (different language, separate codebase). Estimated 8–10 weeks of dedicated work — treat as its own project.

---

## 5. Realistic Cost & Effort Estimate (solo, part-time)

| Phase | Tools | Effort | Infrastructure |
|---|---|---|---|
| **0 — Foundation** | none | 2–3 weeks | ₹75–425/mo |
| **1 — MVP launch** | 1–5, 9, 14, 21, 24, 26 (11 tools) | 6–8 weeks | ₹75–425/mo |
| **2 — Office + OCR** | 8, 10, 11, 12, 13, 31 (6 tools) | 6–8 weeks | ₹425/mo (needs RAM ↑) |
| **3 — Export formats** | 18, 19, 22, 23, 25, 27, 29 (7 tools) | 8–10 weeks | ₹425–800/mo |
| **4 — Hard tools** | 7, 15, 16, 17, 20, 28, 30 (7 tools) | 12–16 weeks | ₹800–1,500/mo |
| **5 — AI + Platform** | 32, 33, 34, paid API | 10–12 weeks | AI credits: ₹0–3,000/mo (metered, paid tiers cover it) |
| **6 — Desktop (conditional)** | Tauri app | 8–10 weeks | new project, only if triggered |

Phase 1 is where you first get AdSense-eligible traffic. Do not build Phase 4 before validating traffic.

---

## 6. Monetization Plan

| Stage | Trigger | Action |
|---|---|---|
| 0–6 mo | <5k pageviews/day | Build + SEO only. AdSense needs content volume first. |
| 6–12 mo | 20k+ pageviews/day | Apply for AdSense. Expected ₹3k–15k/mo. |
| 12 mo+ | Repeat users | Launch Premium: unlimited processing, no ads, no file-size cap, 200-page Smart Split. Price ~₹199/mo. |
| 12 mo+ | Developers | Paid API (100 tasks/mo free, then usage-based) |
| Ongoing | — | Affiliate: print services, e-signature, storage upsells |

**Revenue reality check:** AdSense on PDF-tool traffic pays roughly ₹40–₹150 per 1,000 views. ₹50,000/mo needs roughly 1–1.5 million monthly pageviews. SEO, not ads, is the whole game.

---

## 7. SEO Plan (the actual growth engine)

1. **Programmatic tool pages** — one landing page per tool: `/merge-pdf`, `/compress-pdf`, `/pdf-to-word`… each with unique copy, an embedded free tool, how-to steps, and FAQ.
2. **Long-tail use-case pages** — "how to merge PDF on iPhone", "compress 10MB PDF to under 1MB for email attachment", "redact SSN from PDF".
3. **Blog** — 2 posts/week, keyword-mapped to tool pages, internal links.
4. **Schema markup** — `SoftwareApplication`, `FAQPage`, `BreadcrumbList`, `HowTo`.
5. **Multilingual** — Spanish/Hindi/Portuguese (their 26-language model works; start with 3).
6. **Core Web Vitals** — static export, lazy tool bundle, self-hosted fonts. Target LCP < 2.0s.
7. **Programmatic PDF language pages** — `how-to-{verb}-pdf-in-{language}` for i18n long-tail.

---

## 8. Architecture

```
Browser
  │
  ▼
Cloudflare (CDN, WAF, DNS, TLS)
  │
  ├── /            → static Next.js export (Pages)
  └── /api/*       → Caddy → Node/Fastify app
                            │
                            ├── Redis (BullMQ queues)
                            ├── /tmp work dir (ephemeral, RAM-backed)
                            ├── Ghostscript, qpdf, Tesseract, LibreOffice (binned)
                            └── Cloudflare R2 (result storage, 2h TTL signed URLs)
```

**Security rules:**
- Files auto-deleted 2 hours after processing, always.
- No file ever stored permanently; results served via signed URL.
- Sandbox all shell-outs (`--safe-mode` for Ghostscript, seccomp/containers for LibreOffice).
- Rate-limit anonymous users: e.g. 3 tasks/hour per IP.
- Malware scan uploads (ClamAV optional — resource-heavy).

---

## 9. Next Steps

- [ ] Pick and trademark-search a brand name
- [ ] Register domain
- [ ] Provision Oracle Cloud Always Free ARM instance (fallback: Hetzner CX22)
- [ ] Scaffold Next.js + Fastify monorepo with BullMQ
- [ ] Build auth + file upload pipeline + job queue (foundation for every tool)
- [ ] Ship Phase 1 (11 tools) → launch → measure
- [ ] Only then expand

---

## Decisions — RESOLVED

| # | Question | Your answer |
|---|---|---|
| 1 | Brand name | **`PDFSprocket`** (backups: PDFCask, PDFMoss) — see §1.1 |
| 2 | Hosting | **Oracle Cloud Always Free** ✓ (Hetzner fallback) |
| 3 | AI features | **Yes** — included, credit-metered (§4 Group G) |
| 4 | Desktop app | **Only if needed** — Phase 6, trigger-based |

---

## BUILD LOG

### Phase 0 — Foundation (IN PROGRESS)

**Environment (verified):**
- Node v24.18.0, npm 11.16.0, Python 3.14.6
- ⚠️ **git not installed** — needed before repo init / Phase 2
- ⚠️ PowerShell execution policy blocks `npm.ps1` → use `npm.cmd`
- Disk: plenty free

**Scaffolded:**

```
Default Project/
├── PLAN.md
├── package.json            npm workspaces root
├── tsconfig.base.json      strict, NodeNext, composite
├── tsconfig.json           project references
├── packages/core/          @pdfsprocket/core
│   └── src/
│       ├── types.ts        ToolHandler, ToolContext, JobSnapshot
│       ├── errors.ts       AppError + ErrorCode → HTTP status map
│       ├── registry.ts     ToolRegistry (register/get/list)
│       ├── queue.ts        JobQueue — bounded-concurrency FIFO
│       └── workspace.ts    ephemeral job dirs + 2h TTL sweeper
└── apps/api/               @pdfsprocket/api
    └── src/
        ├── index.ts        Fastify server, 5 routes
        ├── http/request.ts limits + options parsing
        ├── tools/          pdf.ts, merge.ts, split.ts, rotate.ts
        └── test/           tools.test.ts, http.test.ts
```

**Implemented (3 of 34 tools):**

| Tool | Features |
|---|---|
| `merge-pdf` | 2–20 files, preserves page order, custom output name |
| `split-pdf` | `ranges` mode (`1-3,5,8-`) and `every` mode, ≤50 outputs |
| `rotate-pdf` | 90/180/270°, all pages or selected subset, reports count |

**API surface:**
- `GET  /health`
- `GET  /api/tools` — tool catalogue with limits
- `POST /api/tools/:toolId/jobs` — multipart upload → `202 {jobId}`
- `GET  /api/jobs/:jobId` — snapshot (queued/processing/done/failed)
- `GET  /api/jobs/:jobId/download?index=N` — result file

**Safety properties (PLAN.md §8):**
- 100 MB/file, 400 MB/job, 20 files/job — enforced at parser *and* queue layer
- Workspace path traversal blocked (`assertInsideRoot`)
- Results auto-deleted 2h after processing by TTL sweeper
- Non-PDF magic bytes rejected before processing
- Structured errors `{code, message}` — no stack traces leaked
- Tool execution isolated from HTTP layer; queue is swappable for BullMQ later

**Verification:**

| Check | Result |
|---|---|
| `tsc -b --clean && tsc -b` | ✅ pass, 0 errors |
| `npm test` — core | ✅ **11/11** |
| `npm test` — api | ✅ **16/16** |
| **Total** | ✅ **27/27** |
| Live server smoke test | ✅ `/health` ok, `/api/tools` lists 3 tools |

**Bugs found & fixed during build:**
1. `require()` inside ESM workspace writer → switched to top-level `fs/promises` import
2. Result files were deleted before download could read them → workspace now persists until TTL sweep, download reads from disk
3. `readonly` modifiers on `JobSnapshot` blocked queue state transitions → split into mutable `InternalJob`
4. Entry-point detection failed on Windows paths → `pathToFileURL()`

**Next:**
- [x] Install git, `git init`, first commit
- [ ] Remaining Phase 1 tools: Compress (Ghostscript), PDF→JPG, JPG→PDF, Word→PDF (LibreOffice), Watermark, Page numbers, Protect/Unlock, Crop
- [ ] Rate limiting (anonymous: 3 jobs/hour/IP)
- [ ] Oracle instance provisioning + deployment pipeline

### Phase 0b — Frontend (DONE)

**Project moved:** `C:\Users\KD gokhe\Documents\pdfsprocket` (separate from the other projects in `Default Project`).

**Stack deviation from plan:** **Vite + React 19** instead of Next.js. Reason: lighter install/build, no server runtime needed for the static bundle, and it can still deploy free to Cloudflare Pages. Same TS/maintainability profile for this SPA. Revisit only if SEO needs server rendering — for now tool pages are static-marketing + client app, which is fine.

**Added:**

```
apps/web/
├── index.html            SEO title + description
├── vite.config.ts        dev proxy /api + /health → API
└── src/
    ├── main.tsx
    ├── App.tsx           hero, tool grid, coming-soon, security, footer
    ├── api.ts            typed API client (tools/jobs/download)
    ├── tools.ts          per-tool form metadata → option payloads
    ├── styles.css        design system (CSS vars, cards, dropzone)
    └── components/
        ├── icons.tsx     sprocket logo + tool icons
        ├── Dropzone.tsx  drag/drop, multi-file, reorder ↑↓, remove
        └── ToolView.tsx  upload → options → submit → poll → download
```

**API now serves the built frontend** via `@fastify/static` (`apps/web/dist`), so one process = full app.

**Verification:**
- `npm run build:web` → 34 modules, 236 KB JS (74 KB gzip), 6.7 KB CSS
- Live server: `GET /` → HTTP 200 (title "PDFSprocket — Free Online PDF Tools"), both assets 200
- `GET /api/tools` → merge-pdf, split-pdf, rotate-pdf

**Fixed — download race (was misdiagnosed as test flakiness):** `WorkspaceHandle.write()` fired `writeFile()` without awaiting it, and `JobQueue#run` marked the job `done` immediately after. A download arriving right after `done` could `readResult()` before the bytes hit disk → intermittent 404. Fix: `write()` now returns `Promise<string>` and `#run` awaits `Promise.all(...)` before setting `result`/`done`.
- `packages/core/src/types.ts` — `write(name, data): Promise<string>`
- `packages/core/src/workspace.ts` — `async write()` awaits `writeFile`
- `packages/core/src/queue.ts` — `await Promise.all(result.files.map(f => workspace.write(...)))`
- `apps/api/src/test/tools.test.ts` — mock `write: async () => ''`
- Verified: `npm test` run **6×** back-to-back → 27/27 every time (previously intermittent).

### Phase 1a — Version control (DONE)

- `git init -b main` in the project root.
- Repo-local identity (not global): `kailash gokhe <gokhekailash@gmail.com>`.
- `.gitattributes` added (`* text=auto eol=lf`, CRLF for `.bat`/`.cmd`) to stop line-ending churn across platforms.
- First commit `4c928ed` — "Initial commit: PDFSprocket monorepo (core + API + web), merge/split/rotate tools" (40 files). No `node_modules`/`dist`/`runtime`/`.env` tracked.
- Remote not configured yet (no GitHub push performed).



### Phase 1b - SEO, image tools, legal, AdSense (DONE)

- Added 6 sharp-based image tools in `apps/api/src/tools/imageTools.ts`: jpg-to-png, png-to-jpg, image-compressor, image-resizer, passport-photo-maker, signature-resizer. Registry now exposes 35 tools.
- Web UI metadata (accept image/jpeg,image/png + option fields) added to `apps/web/src/tools.ts` for all 6 image tools.
- Added SPA client routes for /about, /contact, /privacy, /terms, /disclaimer; removed the local useParams shim; use react-router's useParams.
- Per-route SEO via `apps/web/src/seo.ts` + `SeoRoute.tsx`: dynamic title, meta description, robots, canonical, Open Graph, Twitter, and JSON-LD (WebSite / SoftwareApplication / WebPage). No fake ratings.
- Per-tool original content in `apps/web/src/toolContent.ts` (intro, how-to steps, FAQs) + related tools.
- Server: `/robots.txt`, `/sitemap.xml` (41 URLs incl. legal pages) and env-gated `/ads.txt`. Origin from `PDFSPROCKET_SITE_ORIGIN`.
- SPA fallback in `apps/api/src/index.ts` notFoundHandler: known page routes 200 index.html, unknown routes 404 index.html, asset/API 404 JSON.
- AdSense: env `VITE_ADSENSE_PUBLISHER_ID` (validated ca-pub-XXXX), Auto Ads + manual `AdSlot`, gated on cookie consent. `/ads.txt` served only when `PDFSPROCKET_ADSENSE_PUBLISHER_ID` is a real pub- ID. Optional GA4 via `VITE_GA_MEASUREMENT_ID` (consent-gated).
- Verified E2E over HTTP: all 6 image tools produce valid outputs (JPG magic FFD8, PNG magic 89504E47); robots/sitemap/ads.txt; SPA routes; 38/38 api tests, 11/11 core tests; web build green.


### Phase 1c - Static prerendering for SEO (DONE)

- Approach: build-time static prerendering with the libraries already installed (`react-dom/server` renderToString + `react-router-dom/server` StaticRouter). No framework migration, no vite-plugin-ssr, no new runtime deps.
- New `apps/web/src/entry-server.tsx` exports `render`, `headFor`, `routes`, `isPublic`, `origin`, `siteName` (all driven by `siteMeta.ts`).
- New `apps/web/src/siteMeta.ts` is the single source of truth for public routes, canonical URLs, per-page SEO, and JSON-LD (shared by the client `SeoRoute` and the prerenderer).
- New `apps/web/src/siteOrigin.ts`: production origin from `PDFSPROCKET_SITE_ORIGIN` (baked in via Vite `define __SITE_ORIGIN__`, default `https://pdfsprocket.com`); rejects localhost/127.0.0.1/0.0.0.0/::1 with a safe fallback.
- New `apps/web/scripts/prerender.mjs`: writes flat `<route>.html` files for the 41 public routes, plus `dist/index.html` (home) and `dist/404.html`. Reuses the built client `index.html` for hashed asset tags, injects per-page title/description/robots/canonical/OG/Twitter/JSON-LD, and embeds the tool list in `<script id="pdfsprocket-tools" type="application/json">`.
- New `apps/web/scripts/check-prerender.mjs`: fails the build unless every page has the right title/canonical/meta/robots/JSON-LD, a non-empty rendered body with an `<h1>`, unique body content, embedded tools JSON, no localhost origin, and no leaked AI env names. Also validates `404.html` is noindex.
- Hydration: `apps/web/src/main.tsx` uses `hydrateRoot` when `#root` has content (and seeds `App` via the `initialTools` prop), otherwise `createRoot`. Consent/AdSense widgets are gated on a mount effect; footer year has `suppressHydrationWarning`.
- Client: tool pages now render their title as `<h1>` (was `<h2>`); no-JS visitors get a `<noscript>` message.
- Server: `apps/api/src/index.ts` notFoundHandler serves the matching prerendered `<route>.html` (200) for known routes, `404.html` (404) for unknown paths, and JSON 404 for `/api/*` and files. Path traversal is stripped and confined to `WEB_DIST`.
- Build wiring: web `build` = `tsc --noEmit` + `vite build` + `vite build --ssr` + `prerender` + `check:prerender`; `vite preview` serves the prerendered `.html` files via middleware.
- Verified: root build green (41 pages, 658 assertions, 0 failures); 49/49 tests (core 11 + api 38); HTTP smoke: `/`, `/merge-pdf`, `/compress-pdf`, `/jpg-to-png`, `/about` all 200 text/html with correct canonical and no localhost; unknown route 404 HTML; `/api/*` JSON 404; sitemap.xml 41 `<loc>` and valid XML; `/ads.txt` 404 when unset. Tool E2E over the job API: merge-pdf -> %PDF, png-to-jpg -> FFD8, image-compressor -> 89504E47.


import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Routes, Route, Link, useNavigate, useLocation, useParams } from 'react-router';
import { fetchTools, type ToolSummary } from './api.ts';
import { metaFor } from './tools.ts';
import { ToolIcon, SprocketMark } from './components/icons.tsx';
import { ToolView } from './components/ToolView.tsx';
import { About, Contact, Privacy, Terms, Disclaimer, CookiePolicy } from './pages.tsx';
import {
  CompressPdfForEmailGuide,
  CompressPdfUnder1MbGuide,
  ConcatenatePdfGuide,
  DeletePdfPagesGuide,
  ExcelToPdfGuide,
  JpgToPdfGuide,
  MergePdfGuide,
  OrganizePdfGuide,
  PdfToJpgGuide,
  PptToPdfGuide,
  ProtectPdfGuide,
  RedactPdfGuide,
  RemovePagesGuide,
  RepairPdfGuide,
  RotatePdfGuide,
  SavePdfAsJpgGuide,
  SeparatePdfPagesGuide,
  SignPdfGuide,
  SplitPdfGuide,
  UnlockPdfGuide,
  WatermarkPdfGuide,
  WordToPdfGuide,
} from './guides.tsx';
import { StatsPage } from './StatsPage.tsx';
import { trackPageview } from './analytics.ts';
import { SeoForPath } from './SeoRoute.tsx';
import { AdsenseAutoAds, ConsentBanner, AdSlot, CookieSettingsButton } from './components/Ads.tsx';
import { GoogleAnalytics } from './components/Analytics.tsx';
import { ScrollReveal } from './components/ScrollReveal.tsx';

const POPULAR_IDS = ['merge-pdf', 'compress-pdf', 'pdf-to-jpg', 'jpg-to-pdf', 'split-pdf', 'image-compressor'];

export function App({ initialTools = [] }: { initialTools?: ToolSummary[] } = {}) {
  const [tools, setTools] = useState<ToolSummary[]>(initialTools);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const currentTool = tools.find((t) => '/' + t.id === location.pathname);

  useEffect(() => {
    fetchTools()
      .then((fresh) => {
        if (fresh.length > 0) setTools(fresh);
      })
      .catch((cause) => {
        if (initialTools.length === 0) {
          setError(cause instanceof Error ? cause.message : 'Could not reach the API.');
        }
      });
  }, [initialTools.length]);

  const goHome = () => {
    navigate('/');
  };

  return (
    <div className="page">
      <SeoForPath path={location.pathname} tool={currentTool} />
      <ScrollManager />
      <ScrollReveal routeKey={location.pathname} />
      <Pageviews />
      <AdsenseAutoAds />
      <GoogleAnalytics />
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand__mark"><SprocketMark /></span>
          <span className="brand__name">PDF<span>Sprocket</span></span>
        </Link>
        <nav className="topbar__nav">
          <Link to="/">Home</Link>
          <a href="/#tools">All Tools</a>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
        </nav>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<Home tools={tools} error={error} />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/cookies" element={<CookiePolicy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/disclaimer" element={<Disclaimer />} />
          <Route path="/guides/compress-pdf-for-email" element={<CompressPdfForEmailGuide />} />
          <Route path="/guides/compress-pdf-under-1mb" element={<CompressPdfUnder1MbGuide />} />
          <Route path="/guides/merge-pdf-files" element={<MergePdfGuide />} />
          <Route path="/guides/split-pdf-pages" element={<SplitPdfGuide />} />
          <Route path="/guides/jpg-to-pdf" element={<JpgToPdfGuide />} />
          <Route path="/guides/pdf-to-jpg" element={<PdfToJpgGuide />} />
          <Route path="/guides/rotate-pdf" element={<RotatePdfGuide />} />
          <Route path="/guides/protect-pdf" element={<ProtectPdfGuide />} />
          <Route path="/guides/unlock-pdf" element={<UnlockPdfGuide />} />
          <Route path="/guides/remove-pdf-pages" element={<RemovePagesGuide />} />
          <Route path="/guides/word-to-pdf" element={<WordToPdfGuide />} />
          <Route path="/guides/sign-pdf" element={<SignPdfGuide />} />
          <Route path="/guides/organize-pdf-pages" element={<OrganizePdfGuide />} />
          <Route path="/guides/watermark-pdf" element={<WatermarkPdfGuide />} />
          <Route path="/guides/excel-to-pdf" element={<ExcelToPdfGuide />} />
          <Route path="/guides/powerpoint-to-pdf" element={<PptToPdfGuide />} />
          <Route path="/guides/repair-pdf" element={<RepairPdfGuide />} />
          <Route path="/guides/concatenate-pdf" element={<ConcatenatePdfGuide />} />
          <Route path="/guides/separate-pdf-pages" element={<SeparatePdfPagesGuide />} />
          <Route path="/guides/redact-pdf" element={<RedactPdfGuide />} />
          <Route path="/guides/delete-pdf-pages" element={<DeletePdfPagesGuide />} />
          <Route path="/guides/save-pdf-as-jpg" element={<SavePdfAsJpgGuide />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/:toolId" element={<ToolPage tools={tools} onBack={goHome} />} />
          <Route path="*" element={<NotFound onBack={goHome} />} />
        </Routes>
      </main>

      <footer className="footer">
        <div className="footer__inner" data-reveal>
          <div className="footer__brand">
            <SprocketMark />
            <span>PDFSprocket</span>
          </div>
          <p className="footer__tagline">
            Free, privacy-first PDF and image tools. Merge, split, convert and compress files
            right in your browser - your files are deleted automatically after two hours.
          </p>
          <nav className="footer__nav" aria-label="Footer">
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/guides/compress-pdf-for-email">Compress PDF for email</Link>
            <Link to="/guides/compress-pdf-under-1mb">Compress PDF under 1 MB</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/cookies">Cookie Policy</Link>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/disclaimer">Disclaimer</Link>
          </nav>
          <CookieSettingsButton />
          <p className="footer__copy" suppressHydrationWarning>© {new Date().getFullYear()} PDFSprocket. All rights reserved.</p>
        </div>
      </footer>
      <ConsentBanner />
    </div>
  );
}

function Home({ tools, error }: { tools: ToolSummary[]; error: string | null }) {
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const clearSearch = () => {
    setQuery('');
    searchRef.current?.focus();
  };
  // Show every tool. Ones this server cannot run yet are marked unavailable
  // and open a page that explains why. AI tools are hidden entirely until an
  // AI provider is configured, so they never sit in the grid looking broken.
  const catalog = tools.filter((t) => !(t.category === 'ai' && t.available === false));
  const filtered = catalog.filter((t) => {
    const q = query.toLowerCase();
    return !q || t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q) || t.id.toLowerCase().includes(q);
  });
  // Re-key only when the visible result set changes, so the grid can do a
  // subtle refresh fade without remounting cards on every keystroke.
  const filteredKey = filtered.map((tool) => tool.id).join('|');

  return (
    <>
      <section className="hero">
        <h1>Every PDF tool you need - right in your browser</h1>
        <p>
          Merge, split and rotate PDFs in seconds. Free, no sign-up, and your files are
          <strong> automatically deleted two hours after processing</strong>.
        </p>
        <div className="search">
          <input ref={searchRef} type="text" placeholder="Search tools (e.g. merge, compress, jpg to pdf)" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search tools" />
          <button
            type="button"
            className={`search__clear${query ? ' is-visible' : ''}`}
            aria-label="Clear search"
            aria-hidden={query ? undefined : true}
            tabIndex={query ? 0 : -1}
            disabled={!query}
            onClick={clearSearch}
          >
            ×
          </button>
        </div>
        {error && <p className="alert alert--error" role="alert">API unavailable: {error}</p>}
      </section>

      <section id="tools" key={filteredKey} className="grid">
        {filtered.map((tool) => {
          const meta = metaFor(tool);
          const available = tool.available !== false;
          return (
            // A real anchor, not a button, so every tool page is crawlable from
            // the homepage even before JavaScript runs.
            <Link
              key={tool.id}
              to={'/' + tool.id}
              className={available ? 'card' : 'card card--off'}
              style={{ ['--accent' as string]: meta.accent }}
            >
              <span className="card__icon"><ToolIcon id={tool.id} /></span>
              <span className="card__title">{tool.title}</span>
              <span className="card__summary">{tool.summary}</span>
              {!available && <span className="card__badge">Unavailable</span>}
            </Link>
          );
        })}

        {tools.length === 0 && !error && <p className="hint">Loading tools…</p>}
        {tools.length > 0 && filtered.length === 0 && (
          <div className="hint hint--empty" role="status">
            <p>No tools match your search.</p>
            <button type="button" className="btn" onClick={clearSearch}>Clear search</button>
          </div>
        )}
      </section>

      <section className="popular" aria-labelledby="popular-heading" data-reveal>
        <h2 id="popular-heading">Popular tools</h2>
        <ul className="popular__list">
          {POPULAR_IDS.map((id) => {
            const tool = catalog.find((t) => t.id === id);
            if (!tool) return null;
            return (
              <li key={id}>
                <Link to={'/' + id} className="popular__chip" style={{ ['--accent' as string]: metaFor(tool).accent }}>
                  <span className="popular__icon"><ToolIcon id={id} size={18} /></span>
                  <span className="popular__label">{tool.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="popular" aria-labelledby="guides-heading" data-reveal>
        <h2 id="guides-heading">PDF guides</h2>
        <ul className="related">
          <li><Link to="/guides/compress-pdf-for-email">Compress PDF for email</Link></li>
          <li><Link to="/guides/compress-pdf-under-1mb">Compress PDF under 1 MB</Link></li>
          <li><Link to="/guides/merge-pdf-files">Merge PDF files</Link></li>
          <li><Link to="/guides/concatenate-pdf">Concatenate PDFs</Link></li>
          <li><Link to="/guides/split-pdf-pages">Split a PDF</Link></li>
          <li><Link to="/guides/separate-pdf-pages">Separate PDF pages</Link></li>
          <li><Link to="/guides/jpg-to-pdf">Convert JPG to PDF</Link></li>
          <li><Link to="/guides/pdf-to-jpg">Convert PDF to JPG</Link></li>
          <li><Link to="/guides/save-pdf-as-jpg">Save PDF as JPG</Link></li>
          <li><Link to="/guides/word-to-pdf">Convert Word to PDF</Link></li>
          <li><Link to="/guides/excel-to-pdf">Convert Excel to PDF</Link></li>
          <li><Link to="/guides/powerpoint-to-pdf">Convert PowerPoint to PDF</Link></li>
          <li><Link to="/guides/rotate-pdf">Rotate PDF pages</Link></li>
          <li><Link to="/guides/remove-pdf-pages">Remove PDF pages</Link></li>
          <li><Link to="/guides/delete-pdf-pages">Delete PDF pages</Link></li>
          <li><Link to="/guides/organize-pdf-pages">Organize PDF pages</Link></li>
          <li><Link to="/guides/protect-pdf">Protect a PDF</Link></li>
          <li><Link to="/guides/unlock-pdf">Unlock a PDF</Link></li>
          <li><Link to="/guides/sign-pdf">Sign a PDF</Link></li>
          <li><Link to="/guides/watermark-pdf">Watermark a PDF</Link></li>
          <li><Link to="/guides/redact-pdf">Redact a PDF</Link></li>
          <li><Link to="/guides/repair-pdf">Repair a PDF</Link></li>
        </ul>
      </section>

      <section id="security" className="security" data-reveal>
        <h2>Built for privacy</h2>
        <div className="security__grid">
          <div>
            <h3>Ephemeral by design</h3>
            <p>Files live in isolated workspaces and are automatically removed after two hours.</p>
          </div>
          <div>
            <h3>Strict limits</h3>
            <p>We enforce per-file and per-job size caps to keep things safe and stable.</p>
          </div>
          <div>
            <h3>Graceful fallbacks</h3>
            <p>Heavy tools report availability instead of crashing when optional binaries are missing.</p>
          </div>
        </div>
      </section>
    </>
  );
}

// Extra links that give a few easy-to-miss tools a guaranteed incoming path
// from closely related pages. Everything here is a real, available tool.
const CURATED_RELATED: Record<string, string[]> = {
  'organize-pdf': ['merge-pdf', 'split-pdf', 'remove-pages', 'extract-pages'],
  'image-resizer': ['image-compressor', 'jpg-to-png', 'png-to-jpg', 'passport-photo-maker'],
  'passport-photo-maker': ['image-resizer', 'signature-resizer', 'image-compressor', 'jpg-to-pdf'],
  'signature-resizer': ['image-resizer', 'passport-photo-maker', 'image-compressor', 'png-to-jpg'],
};

function ToolPage({ tools, onBack }: { tools: ToolSummary[]; onBack: () => void }) {
  const { toolId } = useParams<{ toolId: string }>();
  const tool = tools.find((t) => t.id === toolId);
  if (!tool) {
    return <NotFound onBack={onBack} />;
  }
  const curated = (CURATED_RELATED[tool.id] ?? [])
    .map((id) => tools.find((candidate) => candidate.id === id))
    .filter((candidate): candidate is ToolSummary => candidate !== undefined);
  const curatedIds = new Set(curated.map((candidate) => candidate.id));
  const related = [...curated, ...tools]
    .filter((t) => t.id !== tool.id && t.available !== false)
    .filter((t, index, all) => all.findIndex((candidate) => candidate.id === t.id) === index)
    // Curated links always stay visible; remaining slots prefer the same category.
    .sort((a, b) => {
      const curatedRank = Number(!curatedIds.has(a.id)) - Number(!curatedIds.has(b.id));
      if (curatedRank !== 0) return curatedRank;
      return Number(b.category === tool.category) - Number(a.category === tool.category);
    })
    .slice(0, 6);
  // key remounts ToolView per tool, so an old result or warning from the
  // previous tool can never flash on a freshly opened page.
  return <ToolView key={tool.id} tool={tool} related={related} onBack={onBack} />;
}

/**
 * React Router keeps the scroll position between routes, so opening a tool
 * could land on the bottom of the page (or on the previous tool's result).
 * Scroll to the top on navigation, except when a #hash target is requested.
 */
// useLayoutEffect avoids a visible flash at the old position, but React warns
// about it during the static prerender, so fall back to useEffect on the server.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useIsomorphicLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ block: 'start' });
        return;
      }
    }
    // The stylesheet enables smooth scrolling; force an instant jump so a
    // freshly opened tool starts at the top immediately.
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previous;
  }, [pathname, hash]);

  return null;
}

/** Sends one anonymous cookieless pageview on every client-side navigation. */
function Pageviews() {
  const { pathname } = useLocation();

  useEffect(() => {
    trackPageview(pathname);
  }, [pathname]);

  return null;
}

function NotFound({ onBack }: { onBack: () => void }) {
  return (
    <div style={{ padding: '4rem 1rem', textAlign: 'center' }}>
      <h1>404 - Page not found</h1>
      <p>Sorry, we could not find what you were looking for. The link may be old or the page may have moved.</p>
      <p>You can go back to the homepage, browse all tools, or start with one of these popular tools:</p>
      <ul className="related" style={{ justifyContent: 'center' }}>
        <li><Link to="/">Home</Link></li>
        <li><Link to="/#tools">All tools</Link></li>
        <li><Link to="/merge-pdf">Merge PDF</Link></li>
        <li><Link to="/compress-pdf">Compress PDF</Link></li>
        <li><Link to="/pdf-to-jpg">PDF to JPG</Link></li>
        <li><Link to="/jpg-to-pdf">JPG to PDF</Link></li>
      </ul>
      <button type="button" className="btn" onClick={onBack} style={{ marginTop: '1rem' }}>Go to Home</button>
    </div>
  );
}

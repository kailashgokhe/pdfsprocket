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
          <p className="footer__copy" suppressHydrationWarning>Â© {new Date().getFullYear()} PDFSprocket. All rights reserved.</p>
        </div>
      </footer>
      <ConsentBanner />
    </div>
  );
}

﻿function ToolPoster({ id }: { id: string }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 120 72" className="tool-poster" role="img" focusable="false">
      <rect x="0" y="0" width="120" height="72" rx="12" fill="currentColor" opacity="0.06" />
      <rect x="18" y="14" width="34" height="44" rx="5" fill="#fff" stroke="currentColor" strokeOpacity="0.25" />
      <rect x="58" y="14" width="34" height="44" rx="5" fill="#fff" stroke="currentColor" strokeOpacity="0.25" />
      <rect x="24" y="22" width="18" height="2.5" rx="1.2" fill="currentColor" opacity="0.18" />
      <rect x="24" y="28" width="22" height="2.5" rx="1.2" fill="currentColor" opacity="0.12" />
      <rect x="24" y="34" width="16" height="2.5" rx="1.2" fill="currentColor" opacity="0.12" />
      <rect x="64" y="22" width="18" height="2.5" rx="1.2" fill="currentColor" opacity="0.18" />
      <rect x="64" y="28" width="22" height="2.5" rx="1.2" fill="currentColor" opacity="0.12" />
      <rect x="64" y="34" width="16" height="2.5" rx="1.2" fill="currentColor" opacity="0.12" />
      {id === 'merge-pdf' && <g {...common}><path d="M46 36H74" /><path d="M52 30L46 36L52 42" /><path d="M68 30L74 36L68 42" /></g>}
      {id === 'split-pdf' && <g {...common}><path d="M60 20V52" /><path d="M46 30L40 36L46 42" /><path d="M74 30L80 36L74 42" /></g>}
      {id === 'compress-pdf' && <g {...common}><path d="M48 24L56 36L48 48" /><path d="M72 24L64 36L72 48" /><path d="M58 36H62" /></g>}
      {id === 'pdf-to-jpg' && <g {...common}><rect x="44" y="24" width="32" height="24" rx="4" /><circle cx="54" cy="32" r="3" /><path d="M48 44L56 36L62 41L68 35L76 44" /></g>}
      {id === 'jpg-to-pdf' && <g {...common}><rect x="44" y="24" width="32" height="24" rx="4" /><path d="M56 42V30" /><path d="M50 36L56 30L62 36" /></g>}
      {id === 'image-compressor' && <g {...common}><rect x="44" y="24" width="32" height="24" rx="4" /><path d="M52 32H68M52 40H60" /><path d="M74 52L66 44" /><circle cx="63" cy="41" r="4" /></g>}
      {!['merge-pdf','split-pdf','compress-pdf','pdf-to-jpg','jpg-to-pdf','image-compressor'].includes(id) && <g {...common}><circle cx="60" cy="36" r="10" /><path d="M60 31V36L63 39" /></g>}
    </svg>
  );
}

const GUIDE_CARDS: { to: string; title: string; icon: string }[] = [
  { to: '/guides/compress-pdf-for-email', title: 'Compress PDF for email', icon: 'compress' },
  { to: '/guides/compress-pdf-under-1mb', title: 'Compress PDF under 1 MB', icon: 'compress' },
  { to: '/guides/merge-pdf-files', title: 'Merge PDF files', icon: 'merge' },
  { to: '/guides/concatenate-pdf', title: 'Concatenate PDFs', icon: 'merge' },
  { to: '/guides/split-pdf-pages', title: 'Split a PDF', icon: 'split' },
  { to: '/guides/separate-pdf-pages', title: 'Separate PDF pages', icon: 'split' },
  { to: '/guides/jpg-to-pdf', title: 'Convert JPG to PDF', icon: 'image' },
  { to: '/guides/pdf-to-jpg', title: 'Convert PDF to JPG', icon: 'image' },
  { to: '/guides/save-pdf-as-jpg', title: 'Save PDF as JPG', icon: 'image' },
  { to: '/guides/word-to-pdf', title: 'Convert Word to PDF', icon: 'doc' },
  { to: '/guides/excel-to-pdf', title: 'Convert Excel to PDF', icon: 'doc' },
  { to: '/guides/powerpoint-to-pdf', title: 'Convert PowerPoint to PDF', icon: 'doc' },
  { to: '/guides/rotate-pdf', title: 'Rotate PDF pages', icon: 'rotate' },
  { to: '/guides/remove-pdf-pages', title: 'Remove PDF pages', icon: 'pages' },
  { to: '/guides/delete-pdf-pages', title: 'Delete PDF pages', icon: 'pages' },
  { to: '/guides/organize-pdf-pages', title: 'Organize PDF pages', icon: 'pages' },
  { to: '/guides/protect-pdf', title: 'Protect a PDF', icon: 'lock' },
  { to: '/guides/unlock-pdf', title: 'Unlock a PDF', icon: 'lock' },
  { to: '/guides/sign-pdf', title: 'Sign a PDF', icon: 'sign' },
  { to: '/guides/watermark-pdf', title: 'Watermark a PDF', icon: 'mark' },
  { to: '/guides/redact-pdf', title: 'Redact a PDF', icon: 'mark' },
  { to: '/guides/repair-pdf', title: 'Repair a PDF', icon: 'repair' },
];

function GuideIcon({ name }: { name: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...p}>
      {name === 'merge' && <><path d="M7 7h4v4H7zM13 13h4v4h-4z" /><path d="M11 9h3a1 1 0 011 1v3" /></>}
      {name === 'split' && <><path d="M12 4v16" /><path d="M7 8l-3 4 3 4M17 8l3 4-3 4" /></>}
      {name === 'compress' && <><path d="M7 4v16M12 4v16M17 4v16" /></>}
      {name === 'image' && <><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="9.5" r="1.2" /><path d="M21 16l-5-5-4 4-2-2-5 5" /></>}
      {name === 'doc' && <><path d="M7 3h7l3 3v15H7z" /><path d="M14 3v3h3M9 12h6M9 16h4" /></>}
      {name === 'rotate' && <><path d="M4 12a8 8 0 1 0 2.5-5.7" /><path d="M4 5v4h4" /></>}
      {name === 'pages' && <><path d="M7 3h7l3 3v15H7z" /><path d="M9 12h6M9 16h6" /></>}
      {name === 'lock' && <><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 118 0v3" /></>}
      {name === 'sign' && <><path d="M4 20h16" /><path d="M6 16l9-9 3 3-9 9H6z" /></>}
      {name === 'mark' && <><path d="M12 3l2.9 5.9 6.1.9-4.5 4.3 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.8l6.1-.9z" /></>}
      {name === 'repair' && <><path d="M14.7 6.3a4 4 0 00-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 005.4-5.4l-2.7 2.7-2-2z" /></>}
    </svg>
  );
}

function HeroPoster() {
  return (
    <div className="hero-poster" aria-hidden="true">
      <svg className="hero-poster__svg" viewBox="0 0 720 220" role="img" focusable="false">
        <defs>
          <linearGradient id="hp-red" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f06a66" />
            <stop offset="100%" stopColor="#d92b27" />
          </linearGradient>
          <linearGradient id="hp-paper" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f3f5f8" />
          </linearGradient>
          <filter id="hp-shadow" x="-10%" y="-10%" width="130%" height="140%">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#101828" floodOpacity="0.10" />
          </filter>
        </defs>

        {/* soft background blobs */}
        <ellipse cx="360" cy="118" rx="250" ry="72" fill="#fff5f4" />
        <circle cx="150" cy="70" r="42" fill="#fdeceb" opacity="0.9" />
        <circle cx="585" cy="72" r="34" fill="#fef0ef" opacity="0.9" />

        {/* left file card */}
        <g className="hero-poster__float hero-poster__float--a" filter="url(#hp-shadow)">
          <g transform="translate(150 52) rotate(-8 70 58)">
            <rect x="0" y="0" width="118" height="150" rx="12" fill="url(#hp-paper)" stroke="#e6e8ec" />
            <path d="M86 0 H106 A12 12 0 0 1 118 12 V32 H98 A12 12 0 0 1 86 20 Z" fill="#f1f3f7" />
            <rect x="18" y="34" width="54" height="6" rx="3" fill="#e7e9ee" />
            <rect x="18" y="48" width="72" height="6" rx="3" fill="#eceef2" />
            <rect x="18" y="62" width="66" height="6" rx="3" fill="#eceef2" />
            <rect x="18" y="76" width="44" height="6" rx="3" fill="#eceef2" />
            <rect x="18" y="108" width="42" height="22" rx="7" fill="#fff1f0" />
            <text x="39" y="123" textAnchor="middle" fontSize="11" fontWeight="700" fill="#d92b27" fontFamily="Inter, Arial, sans-serif">PDF</text>
          </g>
        </g>

        {/* center main file card */}
        <g className="hero-poster__float hero-poster__float--b" filter="url(#hp-shadow)">
          <g transform="translate(292 28)">
            <rect x="0" y="0" width="136" height="172" rx="14" fill="url(#hp-paper)" stroke="#e2e5ea" />
            <path d="M100 0 H122 A14 14 0 0 1 136 14 V38 H114 A14 14 0 0 1 100 24 Z" fill="#eef0f4" />
            <rect x="22" y="40" width="62" height="7" rx="3.5" fill="#e3e6eb" />
            <rect x="22" y="56" width="84" height="7" rx="3.5" fill="#eceef2" />
            <rect x="22" y="72" width="78" height="7" rx="3.5" fill="#eceef2" />
            <rect x="22" y="88" width="58" height="7" rx="3.5" fill="#eceef2" />
            <rect x="22" y="120" width="52" height="28" rx="9" fill="url(#hp-red)" />
            <text x="48" y="139" textAnchor="middle" fontSize="12" fontWeight="800" fill="#ffffff" fontFamily="Inter, Arial, sans-serif">PDF</text>
            {/* mini image/chart lines */}
            <rect x="84" y="118" width="30" height="30" rx="8" fill="#f7f8fa" stroke="#eceef2" />
            <circle cx="94" cy="129" r="4" fill="#f7c8c6" />
            <path d="M90 143 L98 134 L103 138 L109 131" stroke="#d92b27" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        </g>

        {/* right file card */}
        <g className="hero-poster__float hero-poster__float--c" filter="url(#hp-shadow)">
          <g transform="translate(452 56) rotate(8 70 58)">
            <rect x="0" y="0" width="118" height="150" rx="12" fill="url(#hp-paper)" stroke="#e6e8ec" />
            <path d="M86 0 H106 A12 12 0 0 1 118 12 V32 H98 A12 12 0 0 1 86 20 Z" fill="#f1f3f7" />
            <rect x="18" y="34" width="54" height="6" rx="3" fill="#e7e9ee" />
            <rect x="18" y="48" width="72" height="6" rx="3" fill="#eceef2" />
            <rect x="18" y="62" width="66" height="6" rx="3" fill="#eceef2" />
            <rect x="18" y="76" width="48" height="6" rx="3" fill="#eceef2" />
            <rect x="18" y="108" width="42" height="22" rx="7" fill="#fff1f0" />
            <text x="39" y="123" textAnchor="middle" fontSize="11" fontWeight="700" fill="#d92b27" fontFamily="Inter, Arial, sans-serif">JPG</text>
          </g>
        </g>

        {/* merge arrow left */}
        <g className="hero-poster__pulse">
          <circle cx="255" cy="118" r="22" fill="#ffffff" stroke="#ecdedd" />
          <path d="M246 118 H264 M259 112 L265 118 L259 124" stroke="#d92b27" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>

        {/* split arrow right */}
        <g className="hero-poster__pulse hero-poster__pulse--delay">
          <circle cx="465" cy="118" r="22" fill="#ffffff" stroke="#ecdedd" />
          <path d="M456 118 H474 M469 112 L475 118 L469 124" stroke="#d92b27" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>

        {/* gear badge */}
        <g className="hero-poster__spin" style={{ transformOrigin: '360px 182px' }}>
          <circle cx="360" cy="182" r="24" fill="url(#hp-red)" />
          <path d="M357.8 167.2 L358.3 164.5 L361.7 164.5 L362.2 167.2 L364.4 168.1 L366.9 166.4 L369.3 168.8 L367.6 171.3 L368.5 173.5 L371.2 174 L371.2 177.4 L368.5 177.9 L367.6 180.1 L369.3 182.6 L366.9 185 L364.4 183.3 L362.2 184.2 L361.7 186.9 L358.3 186.9 L357.8 184.2 L355.6 183.3 L353.1 185 L350.7 182.6 L352.4 180.1 L351.5 177.9 L348.8 177.4 L348.8 174 L351.5 173.5 L352.4 171.3 L350.7 168.8 L353.1 166.4 L355.6 168.1 Z" fill="#ffffff" opacity="0.95" />
          <circle cx="360" cy="175.7" r="4.5" fill="#d92b27" />
        </g>

        {/* tool labels */}
        <g fontFamily="Inter, Arial, sans-serif" fontSize="11" fontWeight="700">
          <g transform="translate(86 178)">
            <rect x="0" y="0" width="72" height="28" rx="14" fill="#ffffff" stroke="#e8eaee" />
            <circle cx="14" cy="14" r="4" fill="#d92b27" />
            <text x="24" y="18" fill="#3d4450">Merge</text>
          </g>
          <g transform="translate(560 178)">
            <rect x="0" y="0" width="76" height="28" rx="14" fill="#ffffff" stroke="#e8eaee" />
            <circle cx="14" cy="14" r="4" fill="#d92b27" />
            <text x="24" y="18" fill="#3d4450">Convert</text>
          </g>
        </g>
      </svg>
      <p className="hero-poster__caption">Merge � Split � Compress � Convert � Secure</p>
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
        <HeroPoster />
        <div className="hero__trust" aria-label="Key benefits">
          <span className="hero__pill"><span className="hero__pill-dot" aria-hidden="true"></span>Free to use</span>
          <span className="hero__pill"><span className="hero__pill-dot" aria-hidden="true"></span>No sign-up</span>
          <span className="hero__pill"><span className="hero__pill-dot" aria-hidden="true"></span>Auto-deleted in 2 hours</span>
        </div>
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
            Ã—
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

        {tools.length === 0 && !error && <p className="hint">Loading toolsâ€¦</p>}
        {tools.length > 0 && filtered.length === 0 && (
          <div className="hint hint--empty" role="status">
            <p>No tools match your search.</p>
            <button type="button" className="btn" onClick={clearSearch}>Clear search</button>
          </div>
        )}
      </section>

      <section className="how" aria-labelledby="how-heading" data-reveal>
        <div className="section-head section-head--center">
          <p className="section-head__eyebrow">Simple workflow</p>
          <h2 id="how-heading">How it works</h2>
        </div>
        <div className="how__grid">
          <div className="how__step">
            <span className="how__num">1</span>
            <div className="how__icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4"/><path d="M8 8l4-4 4 4"/><path d="M4 20h16"/></svg></div>
            <h3>Choose a tool</h3>
            <p>Pick the PDF or image tool you need and upload your file.</p>
          </div>
          <div className="how__step">
            <span className="how__num">2</span>
            <div className="how__icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1 1 0 00.2 1.8l.1.1a2 2 0 01-2.8 2.8l-.1-.1a1 1 0 00-1.8.2 1 1 0 00-.2.6V21a2 2 0 01-4 0v-.1a1 1 0 00-1.8-.2 1 1 0 00-1.8-.2l-.1.1a2 2 0 01-2.8-2.8l.1-.1a1 1 0 00-.2-1.8 1 1 0 00-.6-.2H3a2 2 0 010-4h.1a1 1 0 00.2-1.8l-.1-.1a2 2 0 012.8-2.8l.1.1a1 1 0 001.8-.2 1 1 0 00.2-.6V3a2 2 0 014 0v.1a1 1 0 001.8.2 1 1 0 001.8.2l.1-.1a2 2 0 012.8 2.8l-.1.1a1 1 0 00.2 1.8 1 1 0 00.6.2H21a2 2 0 010 4h-.1a1 1 0 00-.5.2z"/></svg></div>
            <h3>Process securely</h3>
            <p>Your file is processed in an isolated workspace on the server.</p>
          </div>
          <div className="how__step">
            <span className="how__num">3</span>
            <div className="how__icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 21h14"/></svg></div>
            <h3>Download result</h3>
            <p>Get your result instantly. Files are auto-deleted after 2 hours.</p>
          </div>
        </div>
      </section>

      <section className="popular" aria-labelledby="popular-heading" data-reveal>
        <div className="section-head">
          <div>
            <p className="section-head__eyebrow">Most used</p>
            <h2 id="popular-heading">Popular tools</h2>
            <p className="section-head__sub">Quick access to the PDF and image tools people use most.</p>
          </div>
        </div>
        <ul className="popular__grid">
          {POPULAR_IDS.map((id) => {
            const tool = catalog.find((t) => t.id === id);
            if (!tool) return null;
            const meta = metaFor(tool);
            return (
              <li key={id}>
                <Link to={'/' + id} className="popular-card" style={{ ['--accent' as string]: meta.accent }}>
                  <span className="popular-card__art" aria-hidden="true">
                    <ToolPoster id={id} />
                  </span>
                  <span className="popular-card__body">
                    <span className="popular-card__icon"><ToolIcon id={id} size={18} /></span>
                    <span className="popular-card__title">{tool.title}</span>
                    <span className="popular-card__meta">Open tool <span aria-hidden="true">→</span></span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="guides-showcase" aria-labelledby="guides-heading" data-reveal>
        <div className="section-head">
          <div>
            <p className="section-head__eyebrow">Learn & do faster</p>
            <h2 id="guides-heading">PDF guides</h2>
            <p className="section-head__sub">Simple step-by-step guides for common PDF tasks.</p>
          </div>
        </div>
        <ul className="guides-grid">
          {GUIDE_CARDS.map((g) => (
            <li key={g.to}>
              <Link to={g.to} className="guide-card">
                <span className="guide-card__icon" aria-hidden="true"><GuideIcon name={g.icon} /></span>
                <span className="guide-card__body">
                  <span className="guide-card__title">{g.title}</span>
                  <span className="guide-card__meta">Read guide</span>
                </span>
                <span className="guide-card__arrow" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="security" className="security" data-reveal>
        <div className="section-head section-head--center">
          <p className="section-head__eyebrow">Privacy first</p>
          <h2>Built for privacy</h2>
          <p className="section-head__sub">Your files stay yours. We process them temporarily and clean up automatically.</p>
        </div>
        <div className="security__grid">
          <div className="security__card">
            <span className="security__icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg></span>
            <h3>Ephemeral by design</h3>
            <p>Files live in isolated workspaces and are automatically removed after two hours.</p>
          </div>
          <div className="security__card">
            <span className="security__icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l7 4v5c0 5-3 7-7 9-4-2-7-4-7-9V6z"/><path d="M9 12l2 2 4-5"/></svg></span>
            <h3>Strict limits</h3>
            <p>We enforce per-file and per-job size caps to keep things safe and stable.</p>
          </div>
          <div className="security__card">
            <span className="security__icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 7l-8 8-4-4-4 4"/><path d="M16 7h4v4"/></svg></span>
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

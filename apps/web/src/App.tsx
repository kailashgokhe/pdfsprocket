import { useEffect, useState } from 'react';
import { Routes, Route, Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import { fetchTools, type ToolSummary } from './api.ts';
import { metaFor } from './tools.ts';
import { ToolIcon, SprocketMark } from './components/icons.tsx';
import { ToolView } from './components/ToolView.tsx';
import { About, Contact, Privacy, Terms, Disclaimer } from './pages.tsx';
import { SeoForPath } from './SeoRoute.tsx';
import { AdsenseAutoAds, ConsentBanner, AdSlot } from './components/Ads.tsx';
import { GoogleAnalytics } from './components/Analytics.tsx';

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

  const handleToolSelect = (tool: ToolSummary) => {
    navigate('/' + tool.id);
  };

  const goHome = () => {
    navigate('/');
  };

  return (
    <div className="page">
      <SeoForPath path={location.pathname} tool={currentTool} />
      <AdsenseAutoAds />
      <GoogleAnalytics />
      <header className="topbar">
        <button type="button" className="brand" onClick={goHome}>
          <span className="brand__mark"><SprocketMark /></span>
          <span className="brand__name">PDF<span>Sprocket</span></span>
        </button>
          <nav className="topbar__nav">
            <a href="/#tools">Tools</a>
            <button type="button" style={{ background: 'none', border: 0, color: 'var(--muted)', fontWeight: 600, fontSize: 15 }} onClick={goHome}>Home</button>
            <a href="/#security">Security</a>
          </nav>
      </header>

      <Routes>
        <Route path="/" element={<Home tools={tools} error={error} onSelect={handleToolSelect} />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/disclaimer" element={<Disclaimer />} />
        <Route path="/:toolId" element={<ToolPage tools={tools} onBack={goHome} />} />
        <Route path="*" element={<NotFound onBack={goHome} />} />
      </Routes>

      <footer className="footer">
        <div className="footer__inner">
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
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/disclaimer">Disclaimer</Link>
          </nav>
          <p className="footer__copy" suppressHydrationWarning>© {new Date().getFullYear()} PDFSprocket. All rights reserved.</p>
        </div>
      </footer>
      <ConsentBanner />
    </div>
  );
}

function Home({ tools, error, onSelect }: { tools: ToolSummary[]; error: string | null; onSelect: (t: ToolSummary) => void }) {
  const [query, setQuery] = useState('');
  // Only surface tools this server can actually run; never show a broken tool
  // as if it worked.
  const catalog = tools.filter((t) => t.available !== false);
  const filtered = catalog.filter((t) => {
    const q = query.toLowerCase();
    return !q || t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q) || t.id.toLowerCase().includes(q);
  });

  return (
    <>
      <section className="hero">
        <h1>Every PDF tool you need - right in your browser</h1>
        <p>
          Merge, split and rotate PDFs in seconds. Free, no sign-up, and your files are
          <strong> automatically deleted two hours after processing</strong>.
        </p>
        <div className="search">
          <input type="text" placeholder="Search tools (e.g. merge, compress, jpg to pdf)" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search tools" />
        </div>
        {error && <p className="alert alert--error">API unavailable: {error}</p>}
      </section>

      <section id="tools" className="grid">
        {filtered.map((tool) => {
          const meta = metaFor(tool);
          return (
            <button
              key={tool.id}
              type="button"
              className="card"
              onClick={() => onSelect(tool)}
              style={{ ['--accent' as string]: meta.accent }}
            >
              <span className="card__icon"><ToolIcon id={tool.id} /></span>
              <span className="card__title">{tool.title}</span>
              <span className="card__summary">{tool.summary}</span>
            </button>
          );
        })}

        {tools.length === 0 && !error && <p className="hint">Loading tools…</p>}
        {tools.length > 0 && filtered.length === 0 && <p className="hint">No tools match your search.</p>}
      </section>

      <section className="popular" aria-labelledby="popular-heading">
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

      <section id="security" className="security">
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

function ToolPage({ tools, onBack }: { tools: ToolSummary[]; onBack: () => void }) {
  const { toolId } = useParams<{ toolId: string }>();
  const tool = tools.find((t) => t.id === toolId);
  if (!tool) {
    return <NotFound onBack={onBack} />;
  }
  const related = tools
    .filter((t) => t.id !== tool.id && t.category === tool.category && t.available !== false)
    .slice(0, 4);
  return <ToolView tool={tool} related={related} onBack={onBack} />;
}

function NotFound({ onBack }: { onBack: () => void }) {
  return (
    <div style={{ padding: '4rem 1rem', textAlign: 'center' }}>
      <h1>404 - Page not found</h1>
      <p>Sorry, we could not find what you were looking for.</p>
      <button type="button" className="btn" onClick={onBack}>Go to Home</button>
    </div>
  );
}

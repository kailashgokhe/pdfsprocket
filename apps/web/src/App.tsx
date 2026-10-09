import { useEffect, useState } from 'react';
import { fetchTools, type ToolSummary } from './api.ts';
import { metaFor } from './tools.ts';
import { ToolIcon, SprocketMark } from './components/icons.tsx';
import { ToolView } from './components/ToolView.tsx';

const COMING_SOON = [
  'Compress PDF',
  'PDF to JPG',
  'JPG to PDF',
  'Word to PDF',
  'Excel to PDF',
  'Watermark',
  'Page numbers',
  'Protect PDF',
  'Unlock PDF',
  'Crop PDF',
  'OCR PDF',
  'AI Summarizer',
];

export function App() {
  const [tools, setTools] = useState<ToolSummary[]>([]);
  const [selected, setSelected] = useState<ToolSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTools()
      .then(setTools)
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Could not reach the API.'));
  }, []);

  return (
    <div className="page">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => setSelected(null)}>
          <span className="brand__mark"><SprocketMark /></span>
          <span className="brand__name">PDF<span>Sprocket</span></span>
        </button>
        <nav className="topbar__nav">
          <a href="#tools">Tools</a>
          <a href="#security">Security</a>
        </nav>
      </header>

      {selected ? (
        <ToolView tool={selected} onBack={() => setSelected(null)} />
      ) : (
        <>
          <section className="hero">
            <h1>Every PDF tool you need — right in your browser</h1>
            <p>
              Merge, split and rotate PDFs in seconds. Free, no sign-up, and your files are
              <strong> automatically deleted two hours after processing</strong>.
            </p>
            {error && <p className="alert alert--error">API unavailable: {error}</p>}
          </section>

          <section id="tools" className="grid">
            {tools.map((tool) => {
              const meta = metaFor(tool);
              return (
                <button
                  key={tool.id}
                  type="button"
                  className="card"
                  onClick={() => setSelected(tool)}
                  style={{ ['--accent' as string]: meta.accent }}
                >
                  <span className="card__icon"><ToolIcon id={tool.id} /></span>
                  <span className="card__title">{tool.title}</span>
                  <span className="card__summary">{tool.summary}</span>
                </button>
              );
            })}

            {tools.length === 0 && !error && <p className="hint">Loading tools…</p>}
          </section>

          <section className="soon">
            <h2>Coming next</h2>
            <ul>
              {COMING_SOON.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </section>

          <section id="security" className="security">
            <h2>Built for privacy</h2>
            <div className="security__grid">
              <div>
                <h3>Auto-delete in 2 hours</h3>
                <p>Uploaded files and results are removed from our servers automatically. No permanent storage.</p>
              </div>
              <div>
                <h3>No account needed</h3>
                <p>Use every tool without signing up. Nothing to remember, nothing to leak.</p>
              </div>
              <div>
                <h3>HTTPS everywhere</h3>
                <p>Files travel over an encrypted connection. Processing runs in an isolated workspace.</p>
              </div>
            </div>
          </section>
        </>
      )}

      <footer className="footer">
        <span><SprocketMark size={18} /> PDFSprocket</span>
        <span>© {new Date().getFullYear()} — Free online PDF tools</span>
      </footer>
    </div>
  );
}

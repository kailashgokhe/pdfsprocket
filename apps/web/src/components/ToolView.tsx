import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { createJob, downloadUrl, fetchJob, type JobSnapshot, type ToolSummary } from '../api.ts';
import { defaultValues, metaFor, missingRequired, visibleFields, type OptionField } from '../tools.ts';
import { contentFor } from '../toolContent.ts';
import { AdSlot } from './Ads.tsx';
import { Dropzone } from './Dropzone.tsx';
import { EditPdfEditor } from './EditPdfEditor.tsx';
import { ToolIcon } from './icons.tsx';

interface ToolViewProps {
  tool: ToolSummary;
  related?: ToolSummary[];
  onBack(): void;
}
function Field({
  field,
  value,
  onChange,
}: {
  field: OptionField;
  value: string;
  onChange(value: string): void;
}) {
  const label = (
    <label className="field__label" htmlFor={field.name}>
      {field.label}
      {field.required && <span style={{ color: '#dc2626' }}>*</span>}
    </label>
  );

  return (
    <div className="field">
      {label}
      {field.kind === 'select' && (
        <select id={field.name} value={value} onChange={(event) => onChange(event.target.value)}>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
      {field.kind === 'number' && (
        <input
          id={field.name}
          type="number"
          min={field.min}
          max={field.max}
          step={field.step}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {field.kind === 'text' && (
        <input
          id={field.name}
          type="text"
          placeholder={field.placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {field.kind === 'textarea' && (
        <textarea
          id={field.name}
          rows={4}
          placeholder={field.placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          style={{ resize: 'vertical' }}
        />
      )}
      {field.kind === 'checkbox' && (
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            id={field.name}
            type="checkbox"
            checked={value === 'true'}
            onChange={(event) => onChange(event.target.checked ? 'true' : 'false')}
          />
          <span style={{ fontSize: '14px', color: 'var(--muted)' }}>{field.label}</span>
        </label>
      )}
      {field.help && <p className="field__help">{field.help}</p>}
    </div>
  );
}

export function ToolView({ tool, related = [], onBack }: ToolViewProps) {
  const meta = useMemo(() => metaFor(tool), [tool]);
  const content = useMemo(() => contentFor(tool), [tool]);
  const unavailable = tool.available === false;
  const [files, setFiles] = useState<File[]>([]);
  const [values, setValues] = useState<Record<string, string>>(() => defaultValues(meta));
  const [job, setJob] = useState<JobSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFiles([]);
    setValues(defaultValues(meta));
    setJob(null);
    setError(null);
  }, [meta]);

  useEffect(() => {
    if (!job || job.state === 'done' || job.state === 'failed') return;
    const timer = setInterval(async () => {
      try {
        setJob(await fetchJob(job.jobId));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Could not read job status.');
      }
    }, 400);
    return () => clearInterval(timer);
  }, [job]);

  const multiple = tool.limits.maxFiles > 1;
  const enoughFiles = files.length >= tool.limits.minFiles;
  const fields = visibleFields(meta, values);
  const requiredMissing = missingRequired(meta, values);

  async function submit() {
    setError(null);
    setJob(null);
    setBusy(true);
    try {
      const options = meta.toOptions(values);
      const jobId = await createJob(tool.id, files, options);
      setJob({ jobId, toolId: tool.id, state: 'queued', createdAt: Date.now() });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <section className="workspace">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li><Link to="/">Home</Link></li>
          <li><Link to="/#tools">All tools</Link></li>
          <li aria-current="page">{tool.title}</li>
        </ol>
      </nav>
      <button type="button" className="back" onClick={onBack}>
        ← All tools
      </button>

      <header className="workspace__head" style={{ ['--accent' as string]: meta.accent, borderColor: meta.accent }}>
        <span className="workspace__icon" style={{ background: meta.accent }}>
          <ToolIcon id={tool.id} size={26} />
        </span>
        <div className="workspace__head-copy">
          <p className="workspace__eyebrow">PDFSprocket tool</p>
          <h1>{tool.title}</h1>
          <p>{tool.summary}</p>
          <div className="workspace__meta" aria-label="Tool benefits">
            <span>Free</span>
            <span>No sign-up</span>
            <span>Auto-deleted in 2 hours</span>
          </div>
        </div>
        <div className="workspace__art" aria-hidden="true">
          <svg viewBox="0 0 160 120" width="160" height="120" focusable="false">
            <defs>
              <linearGradient id="twg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0.04" />
              </linearGradient>
            </defs>
            <circle cx="112" cy="42" r="34" fill="url(#twg)" />
            <circle cx="44" cy="82" r="22" fill="url(#twg)" />
            <rect x="42" y="22" width="52" height="72" rx="10" fill="#fff" stroke="currentColor" strokeOpacity="0.25" />
            <path d="M78 22 H84 A10 10 0 0 1 94 32 V38 H88 A10 10 0 0 1 78 28 Z" fill="currentColor" fillOpacity="0.10" />
            <rect x="52" y="40" width="24" height="4" rx="2" fill="currentColor" fillOpacity="0.18" />
            <rect x="52" y="50" width="32" height="4" rx="2" fill="currentColor" fillOpacity="0.12" />
            <rect x="52" y="60" width="28" height="4" rx="2" fill="currentColor" fillOpacity="0.12" />
            <rect x="52" y="74" width="20" height="10" rx="5" fill="currentColor" fillOpacity="0.16" />
            <path d="M100 72l10 10 18-20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </header>

      {unavailable && (
        <p className="alert alert--warn">
          This tool is temporarily unavailable on this server. Its dependencies are not installed right now, so
          processing is disabled to avoid failures. Please try again later or use a related tool.
        </p>
      )}

      <div className="workspace__body">
        {tool.id === 'edit-pdf' ? (
          <EditPdfEditor tool={tool} disabled={unavailable} />
        ) : (
          <>
        <Dropzone
          accept={meta.accept}
          kindLabel={meta.kindLabel}
          multiple={multiple}
          maxFiles={tool.limits.maxFiles}
          files={files}
          onChange={setFiles}
          onError={setError}
          disabled={unavailable}
        />

        {meta.fields.length > 0 && (
          <div className="options">
            {fields.map((field) => (
              <Field
                key={field.name}
                field={field}
                value={values[field.name] ?? (field.kind === 'checkbox' ? 'false' : '')}
                onChange={(next) => setValues((prev) => ({ ...prev, [field.name]: next }))}
              />
            ))}
          </div>
        )}

        {error && <p className="alert alert--error" role="alert">{error}</p>}

        {!job && (
          <button
            type="button"
            className="cta"
            style={{ ['--cta-bg' as string]: meta.accent }}
            disabled={unavailable || !enoughFiles || busy || requiredMissing.length > 0}
            aria-busy={busy || undefined}
            onClick={submit}
          >
            {busy ? 'Uploading…' : tool.title}
          </button>
        )}

        {!enoughFiles && !job && (
          <p className="hint">
            {tool.limits.minFiles > 1
              ? `Add at least ${tool.limits.minFiles} files to continue.`
              : `Add a ${meta.kindLabel.toLowerCase()} to continue.`}
          </p>
        )}
        {enoughFiles && requiredMissing.length > 0 && !job && (
          <p className="hint">Fill the required fields to continue.</p>
        )}

        {job && (
          <div className={`result result--${job.state}`}>
            {job.state !== 'done' && job.state !== 'failed' && (
              <p className="result__status" role="status" aria-live="polite">
                <span className="spinner" aria-hidden="true" /> {job.state === 'queued' ? 'Waiting in queue…' : 'Processing…'}
              </p>
            )}

            {job.state === 'failed' && (
              <p className="alert alert--error" role="alert">{job.error?.message ?? 'Processing failed.'}</p>
            )}

            {job.state === 'done' && job.result && (
              <>
                <p className="result__status" role="status" aria-live="polite">✓ Done — {job.result.files.length} file(s) ready</p>
                {job.result.warnings?.map((warning) => (
                  <p key={warning} className="alert alert--warn">{warning}</p>
                ))}
                <ul className="downloads">
                  {job.result.files.map((file, index) => (
                    <li key={file.filename}>
                      <span className="downloads__name">{file.filename}</span>
                      <a className="download" href={downloadUrl(job.jobId, index)} download>
                        Download
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {(job.state === 'done' || job.state === 'failed') && (
              <button
                type="button"
                className="back"
                onClick={() => {
                  setJob(null);
                  setFiles([]);
                }}
              >
                Run again
              </button>
            )}
          </div>
        )}
          </>
        )}
      </div>
    </section>

    <section className="tool-content" data-reveal>
      <h2>About the {tool.title} tool</h2>
      <p>{content.intro}</p>
      {content.sections?.map((section) => (
        <section key={section.heading}>
          <h3>{section.heading}</h3>
          {section.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>
      ))}
      <h3>How to use {tool.title}</h3>
      <ol>
        {content.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {content.faqs.length > 0 && (
        <>
          <h3>Frequently asked questions</h3>
          <dl className="faq">
            {content.faqs.map((item) => (
              <div key={item.q}>
                <dt>{item.q}</dt>
                <dd>{item.a}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <AdSlot />
      {related.length > 0 && (
        <>
          <h3>Related tools</h3>
          <ul className="related">
            {related.map((item) => (
              <li key={item.id}>
                <Link to={'/' + item.id}>{item.title}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {content.links && content.links.length > 0 && (
        <>
          <h3>Helpful guides</h3>
          <ul className="related">
            {content.links.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
    </>
  );
}

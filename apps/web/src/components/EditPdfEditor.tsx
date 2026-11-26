import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { createJob, downloadUrl, fetchJob, type JobSnapshot, type ToolSummary } from '../api.ts';
import { Dropzone } from './Dropzone.tsx';

type Tool = 'select' | 'text' | 'highlight' | 'whiteout';
type FontFamily = 'Helvetica' | 'Times' | 'Courier';

interface TextItem {
  id: string;
  kind: 'text';
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  fontSize: number;
  font: FontFamily;
  bold: boolean;
  color: string;
}

interface BoxItem {
  id: string;
  kind: 'highlight' | 'whiteout';
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

type Item = TextItem | BoxItem;

interface Draft {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface DragMove {
  mode: 'move';
  id: string;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
}

interface DragCreate {
  mode: 'create';
  kind: 'highlight' | 'whiteout';
  startU: number;
  startV: number;
}

type Drag = DragMove | DragCreate;

const FONT_CSS: Record<FontFamily, string> = {
  Helvetica: 'Helvetica, Arial, sans-serif',
  Times: '"Times New Roman", Times, serif',
  Courier: '"Courier New", Courier, monospace',
};

let idSeed = 0;
const nextId = () => `edit-${Date.now().toString(36)}-${(idSeed += 1)}`;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function withAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function toApiEdit(item: Item): Record<string, unknown> {
  if (item.kind === 'text') {
    return {
      type: 'text',
      page: item.page,
      x: item.x,
      y: item.y,
      text: item.text,
      font: item.font,
      bold: item.bold,
      fontSize: item.fontSize,
      color: item.color,
    };
  }
  return { type: item.kind, page: item.page, x: item.x, y: item.y, width: item.width, height: item.height, color: item.color };
}

function describePdfError(cause: unknown): string {
  const name = (cause as { name?: string })?.name;
  if (name === 'PasswordException') {
    return 'This PDF is password-protected. Remove the password with Unlock PDF, then try editing again.';
  }
  return 'This PDF could not be opened. It may be damaged or use an unsupported format.';
}

export function EditPdfEditor({ tool, disabled = false }: { tool: ToolSummary; disabled?: boolean }) {
  const [file, setFile] = useState<File | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [toolMode, setToolMode] = useState<Tool>('select');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [loading, setLoading] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<JobSnapshot | null>(null);
  const [busy, setBusy] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pdfRef = useRef<PDFDocumentProxy | null>(null);
  const draftRef = useRef<Draft | null>(null);

  const pageItems = useMemo(() => items.filter((item) => item.page === page - 1), [items, page]);
  const selectedItem = useMemo(
    () => items.find((item) => item.id === selected && item.page === page - 1) ?? null,
    [items, selected, page],
  );

  // Load the document. pdf.js is imported dynamically so the static prerender
  // (which renders this component on the server) never touches browser APIs.
  useEffect(() => {
    let cancelled = false;
    setItems([]);
    setSelected(null);
    setDraft(null);
    draftRef.current = null;
    setPage(1);
    setJob(null);
    setError(null);
    setRenderError(null);

    if (!file) {
      void pdfRef.current?.destroy();
      pdfRef.current = null;
      setPdfDoc(null);
      setPageCount(0);
      return;
    }

    setLoading(true);
    (async () => {
      try {
        const [{ default: workerUrl }, pdfjs] = await Promise.all([
          import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
          import('pdfjs-dist'),
        ]);
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        const data = new Uint8Array(await file.arrayBuffer());
        const doc = await pdfjs.getDocument({ data }).promise;
        if (cancelled) {
          void doc.destroy();
          return;
        }
        void pdfRef.current?.destroy();
        pdfRef.current = doc;
        setPdfDoc(doc);
        setPageCount(doc.numPages);
      } catch (cause) {
        if (!cancelled) setRenderError(describePdfError(cause));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [file]);

  useEffect(() => () => { void pdfRef.current?.destroy(); }, []);

  // Render the current page into the canvas at the chosen zoom.
  useEffect(() => {
    if (!pdfDoc) return;
    let cancelled = false;
    let task: { cancel(): void; promise: Promise<void> } | undefined;

    (async () => {
      try {
        const pdfPage = await pdfDoc.getPage(page);
        if (cancelled) return;
        const viewport = pdfPage.getViewport({ scale: zoom });
        setStage({ width: viewport.width, height: viewport.height });

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(viewport.width * ratio);
        canvas.height = Math.floor(viewport.height * ratio);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        const context = canvas.getContext('2d');
        if (!context) return;

        const render = pdfPage.render({
          canvasContext: context,
          viewport,
          transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
        });
        task = render;
        await render.promise;
      } catch (cause) {
        if (!cancelled && (cause as { name?: string })?.name !== 'RenderingCancelledException') {
          setRenderError('This page could not be rendered. Try another page or another file.');
        }
      }
    })();

    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [pdfDoc, page, zoom]);

  // Poll the processing job started by "Save edited PDF".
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

  // Move an item, or drag out a new highlight/whiteout box.
  useEffect(() => {
    if (!drag || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const onMove = (event: PointerEvent) => {
      if (drag.mode === 'move') {
        const dx = (event.clientX - drag.startClientX) / rect.width;
        const dy = (event.clientY - drag.startClientY) / rect.height;
        setItems((prev) => prev.map((item) => (
          item.id === drag.id
            ? { ...item, x: clamp(drag.originX + dx, 0, 1), y: clamp(drag.originY + dy, 0, 1) }
            : item
        )));
        return;
      }
      const u = clamp((event.clientX - rect.left) / rect.width, 0, 1);
      const v = clamp((event.clientY - rect.top) / rect.height, 0, 1);
      const next: Draft = {
        x: Math.min(drag.startU, u),
        y: Math.min(drag.startV, v),
        width: Math.abs(u - drag.startU),
        height: Math.abs(v - drag.startV),
      };
      draftRef.current = next;
      setDraft(next);
    };

    const onUp = () => {
      if (drag.mode === 'create') {
        const box = draftRef.current;
        if (box && box.width > 0.004 && box.height > 0.004) {
          const item: BoxItem = {
            id: nextId(),
            kind: drag.kind,
            page: page - 1,
            ...box,
            color: drag.kind === 'whiteout' ? '#ffffff' : '#fde68a',
          };
          setItems((prev) => [...prev, item]);
          setSelected(item.id);
          setToolMode('select');
        }
        draftRef.current = null;
        setDraft(null);
      }
      setDrag(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp, { once: true });
    window.addEventListener('pointercancel', onUp, { once: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [drag, page]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || Boolean(target?.isContentEditable);
      if (typing) return;
      if ((event.key === 'Delete' || event.key === 'Backspace') && selected) {
        event.preventDefault();
        setItems((prev) => prev.filter((item) => item.id !== selected));
        setSelected(null);
      } else if (event.key === 'Escape') {
        setSelected(null);
        setToolMode('select');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  function fraction(event: ReactPointerEvent<HTMLDivElement>) {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { u: 0, v: 0 };
    return {
      u: clamp((event.clientX - rect.left) / rect.width, 0, 1),
      v: clamp((event.clientY - rect.top) / rect.height, 0, 1),
    };
  }

  function onStagePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pdfDoc || disabled) return;
    const { u, v } = fraction(event);

    if (toolMode === 'text') {
      const item: TextItem = {
        id: nextId(),
        kind: 'text',
        page: page - 1,
        x: clamp(u, 0, 0.9),
        y: clamp(v, 0, 0.96),
        width: 0,
        height: 0,
        text: 'Your text',
        fontSize: 16,
        font: 'Helvetica',
        bold: false,
        color: '#111827',
      };
      setItems((prev) => [...prev, item]);
      setSelected(item.id);
      setToolMode('select');
      return;
    }

    if (toolMode === 'highlight' || toolMode === 'whiteout') {
      setSelected(null);
      setDrag({ mode: 'create', kind: toolMode, startU: u, startV: v });
      return;
    }

    setSelected(null);
  }

  function onItemPointerDown(event: ReactPointerEvent<HTMLDivElement>, item: Item) {
    if (disabled) return;
    if (toolMode === 'highlight' || toolMode === 'whiteout') return; // let the stage draw a new box
    event.stopPropagation();
    setSelected(item.id);
    setDrag({
      mode: 'move',
      id: item.id,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: item.x,
      originY: item.y,
    });
  }

  function updateSelected(patch: Partial<TextItem> & Partial<BoxItem>) {
    if (!selected) return;
    setItems((prev) => prev.map((item) => (item.id === selected ? ({ ...item, ...patch } as Item) : item)));
  }

  function removeSelected() {
    if (!selected) return;
    setItems((prev) => prev.filter((item) => item.id !== selected));
    setSelected(null);
  }

  function clearEdits() {
    setItems([]);
    setSelected(null);
    setDraft(null);
    draftRef.current = null;
  }

  function goToPage(next: number) {
    setPage(clamp(next, 1, Math.max(1, pageCount)));
    setSelected(null);
    setDraft(null);
    draftRef.current = null;
  }

  async function submit() {
    if (!file || items.length === 0) return;
    setError(null);
    setJob(null);
    setBusy(true);
    try {
      const jobId = await createJob(tool.id, [file], { edits: items.map(toApiEdit) });
      setJob({ jobId, toolId: tool.id, state: 'queued', createdAt: Date.now() });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  const ready = Boolean(file) && Boolean(pdfDoc) && items.length > 0 && !disabled;
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="pdf-editor">
      <Dropzone
        accept="application/pdf"
        kindLabel="PDF"
        multiple={false}
        maxFiles={1}
        files={file ? [file] : []}
        onChange={(files) => setFile(files[0] ?? null)}
        onError={setError}
        disabled={disabled}
      />

      {error && <p className="alert alert--error">{error}</p>}

      {loading && (
        <p className="result__status pdf-editor__loading"><span className="spinner" /> Opening PDF…</p>
      )}

      {renderError && <p className="alert alert--error">{renderError}</p>}

      {pdfDoc && !renderError && (
        <>
          <div className="pdf-editor__toolbar" role="toolbar" aria-label="Editing tools">
            <div className="pdf-editor__tools">
              <button type="button" className={toolMode === 'select' ? 'is-active' : ''} onClick={() => setToolMode('select')} aria-pressed={toolMode === 'select'}>
                Select
              </button>
              <button type="button" className={toolMode === 'text' ? 'is-active' : ''} onClick={() => setToolMode('text')} aria-pressed={toolMode === 'text'}>
                + Text
              </button>
              <button type="button" className={toolMode === 'highlight' ? 'is-active' : ''} onClick={() => setToolMode('highlight')} aria-pressed={toolMode === 'highlight'}>
                Highlight
              </button>
              <button type="button" className={toolMode === 'whiteout' ? 'is-active' : ''} onClick={() => setToolMode('whiteout')} aria-pressed={toolMode === 'whiteout'}>
                Whiteout
              </button>
            </div>

            <div className="pdf-editor__pager">
              <button type="button" onClick={() => goToPage(page - 1)} disabled={page <= 1} aria-label="Previous page">‹</button>
              <span>Page {page} of {pageCount}</span>
              <button type="button" onClick={() => goToPage(page + 1)} disabled={page >= pageCount} aria-label="Next page">›</button>
            </div>

            <div className="pdf-editor__zoom">
              <button type="button" onClick={() => setZoom((value) => clamp(value - 0.2, 0.4, 2.4))} aria-label="Zoom out">−</button>
              <span>{zoomPercent}%</span>
              <button type="button" onClick={() => setZoom((value) => clamp(value + 0.2, 0.4, 2.4))} aria-label="Zoom in">+</button>
            </div>
          </div>

          <p className="pdf-editor__hint">
            {toolMode === 'text' && 'Click anywhere on the page to place a text box.'}
            {toolMode === 'highlight' && 'Drag across the page to draw a highlight.'}
            {toolMode === 'whiteout' && 'Drag over content to cover it with a white box.'}
            {toolMode === 'select' && 'Click an item to select it, then drag to move. Press Delete to remove it.'}
          </p>

          <div className="pdf-editor__scroll">
            <div
              className={`pdf-editor__stage ${toolMode !== 'select' ? 'is-drawing' : ''}`}
              ref={stageRef}
              style={{ width: stage.width || undefined, height: stage.height || undefined }}
              onPointerDown={onStagePointerDown}
            >
              <canvas ref={canvasRef} className="pdf-editor__canvas" />
              <div className="pdf-editor__overlay">
                {pageItems.map((item) => {
                  if (item.kind === 'text') {
                    return (
                      <div
                        key={item.id}
                        className={`pdf-edit-text${selected === item.id ? ' is-selected' : ''}`}
                        style={{
                          left: `${item.x * 100}%`,
                          top: `${item.y * 100}%`,
                          maxWidth: `${(1 - item.x) * 100}%`,
                          fontSize: `${item.fontSize * zoom}px`,
                          fontFamily: FONT_CSS[item.font],
                          fontWeight: item.bold ? 700 : 400,
                          color: item.color,
                        }}
                        onPointerDown={(event) => onItemPointerDown(event, item)}
                      >
                        {item.text || ' '}
                      </div>
                    );
                  }
                  return (
                    <div
                      key={item.id}
                      className={`pdf-edit-box${selected === item.id ? ' is-selected' : ''}`}
                      style={{
                        left: `${item.x * 100}%`,
                        top: `${item.y * 100}%`,
                        width: `${item.width * 100}%`,
                        height: `${item.height * 100}%`,
                        background: item.kind === 'highlight' ? withAlpha(item.color, 0.45) : item.color,
                      }}
                      onPointerDown={(event) => onItemPointerDown(event, item)}
                    />
                  );
                })}
                {draft && (
                  <div
                    className="pdf-edit-box pdf-edit-box--draft"
                    style={{
                      left: `${draft.x * 100}%`,
                      top: `${draft.y * 100}%`,
                      width: `${draft.width * 100}%`,
                      height: `${draft.height * 100}%`,
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="pdf-editor__panel">
            <div className="pdf-editor__panel-head">
              <strong>{selectedItem ? (selectedItem.kind === 'text' ? 'Text box' : selectedItem.kind === 'highlight' ? 'Highlight' : 'Whiteout') : 'Nothing selected'}</strong>
              <span className="pdf-editor__count">{items.length} edit(s) total</span>
            </div>

            {selectedItem?.kind === 'text' && (
              <div className="pdf-editor__fields">
                <label className="field">
                  <span className="field__label">Text</span>
                  <textarea
                    rows={3}
                    value={selectedItem.text}
                    onChange={(event) => updateSelected({ text: event.target.value })}
                    style={{ resize: 'vertical' }}
                  />
                </label>
                <label className="field">
                  <span className="field__label">Font</span>
                  <select value={selectedItem.font} onChange={(event) => updateSelected({ font: event.target.value as FontFamily })}>
                    <option value="Helvetica">Helvetica (sans)</option>
                    <option value="Times">Times (serif)</option>
                    <option value="Courier">Courier (mono)</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field__label">Size (pt)</span>
                  <input
                    type="number"
                    min={4}
                    max={144}
                    value={selectedItem.fontSize}
                    onChange={(event) => updateSelected({ fontSize: clamp(Number(event.target.value) || 16, 4, 144) })}
                  />
                </label>
                <label className="field">
                  <span className="field__label">Colour</span>
                  <input type="color" value={selectedItem.color} onChange={(event) => updateSelected({ color: event.target.value })} />
                </label>
                <label className="field field--check">
                  <input type="checkbox" checked={selectedItem.bold} onChange={(event) => updateSelected({ bold: event.target.checked })} />
                  <span>Bold</span>
                </label>
              </div>
            )}

            {selectedItem && selectedItem.kind !== 'text' && (
              <div className="pdf-editor__fields">
                <label className="field">
                  <span className="field__label">Colour</span>
                  <input type="color" value={selectedItem.color} onChange={(event) => updateSelected({ color: event.target.value })} />
                </label>
                <p className="field__help">
                  {selectedItem.kind === 'whiteout'
                    ? 'A solid box that hides whatever is underneath.'
                    : 'A translucent box that marks text without hiding it.'}
                </p>
              </div>
            )}

            {!selectedItem && (
              <p className="pdf-editor__empty">
                Add text or drag a highlight/whiteout on the page. Select an existing item to change its colour, size or wording.
              </p>
            )}

            <div className="pdf-editor__panel-actions">
              <button type="button" className="btn btn--ghost" onClick={removeSelected} disabled={!selectedItem}>
                Delete selected
              </button>
              <button type="button" className="btn btn--ghost" onClick={clearEdits} disabled={items.length === 0}>
                Clear all edits
              </button>
            </div>
          </div>

          {!job && (
            <>
              <button
                type="button"
                className="cta"
                disabled={!ready || busy}
                onClick={submit}
              >
                {busy ? 'Uploading…' : 'Save edited PDF'}
              </button>
              {items.length === 0 && <p className="hint">Add at least one text box, highlight or whiteout to continue.</p>}
            </>
          )}

          {job && (
            <div className="result">
              {job.state !== 'done' && job.state !== 'failed' && (
                <p className="result__status">
                  <span className="spinner" /> {job.state === 'queued' ? 'Waiting in queue…' : 'Applying edits…'}
                </p>
              )}

              {job.state === 'failed' && (
                <p className="alert alert--error">{job.error?.message ?? 'Processing failed.'}</p>
              )}

              {job.state === 'done' && job.result && (
                <>
                  <p className="result__status">✓ Done — your edited PDF is ready</p>
                  {job.result.warnings?.map((warning) => (
                    <p key={warning} className="alert alert--warn">{warning}</p>
                  ))}
                  <ul className="downloads">
                    {job.result.files.map((result, index) => (
                      <li key={result.filename}>
                        <span className="downloads__name">{result.filename}</span>
                        <a className="download" href={downloadUrl(job.jobId, index)} download>
                          Download
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {(job.state === 'done' || job.state === 'failed') && (
                <button type="button" className="back" onClick={() => setJob(null)}>
                  Keep editing
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

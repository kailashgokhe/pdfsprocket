import { GHOSTSCRIPT, QPDF, SOFFICE, OCRMYPDF } from './bin/bins.js';
import { resolveBinary } from './bin/exec.js';
import { aiConfigured } from './ai.js';

/**
 * Optional runtime dependencies a tool may need. A tool is only advertised as
 * "available" when every dependency it needs is present on this host, so the
 * UI can hide or disable it instead of offering a broken tool.
 */
export interface AvailabilityDeps {
  ghostscript: boolean;
  qpdf: boolean;
  soffice: boolean;
  ocrmypdf: boolean;
  puppeteer: boolean;
  ai: boolean;
}

export type DependencyKey = keyof AvailabilityDeps;

/**
 * Declares which optional dependencies each tool needs. Tools not listed here
 * rely only on bundled libraries (pdf-lib / sharp) and are always available.
 */
const TOOL_DEPENDENCIES: Record<string, DependencyKey[]> = {
  'compress-pdf': ['ghostscript'],
  'pdf-to-jpg': ['ghostscript'],
  'pdf-to-pdfa': ['ghostscript'],
  'redact-pdf': ['ghostscript'],
  'pdf-to-markdown': ['ghostscript'],
  'compare-pdf': ['ghostscript'],
  // AI tools also read text via Ghostscript before calling the model.
  'ai-summarizer': ['ai', 'ghostscript'],
  'translate-pdf': ['ai', 'ghostscript'],
  'repair-pdf': ['qpdf'],
  'protect-pdf': ['qpdf'],
  'unlock-pdf': ['qpdf'],
  'word-to-pdf': ['soffice'],
  'excel-to-pdf': ['soffice'],
  'powerpoint-to-pdf': ['soffice'],
  'ocr-pdf': ['ocrmypdf'],
  'html-to-pdf': ['puppeteer'],
};

async function detectPuppeteer(): Promise<boolean> {
  for (const name of ['puppeteer', 'puppeteer-core', '@puppeteer/browsers']) {
    try {
      const mod = (await import(name)) as { default?: { launch?: unknown }; launch?: unknown };
      const candidate = (mod.default ?? mod) as { launch?: unknown };
      if (candidate && typeof candidate.launch === 'function') return true;
    } catch {
      // try next
    }
  }
  return false;
}

/** Probes every optional dependency once. Cached by the underlying resolveBinary. */
export async function probeAvailabilityDeps(): Promise<AvailabilityDeps> {
  const [ghostscript, qpdf, soffice, ocrmypdf, puppeteer] = await Promise.all([
    resolveBinary(GHOSTSCRIPT).then(Boolean),
    resolveBinary(QPDF).then(Boolean),
    resolveBinary(SOFFICE).then(Boolean),
    resolveBinary(OCRMYPDF).then(Boolean),
    detectPuppeteer(),
  ]);
  return { ghostscript, qpdf, soffice, ocrmypdf, puppeteer, ai: aiConfigured() };
}

export function isToolAvailable(toolId: string, deps: AvailabilityDeps): boolean {
  const needed = TOOL_DEPENDENCIES[toolId];
  if (!needed) return true;
  return needed.every((key) => deps[key]);
}

/** Builds an `id -> available` map for the given tool ids. */
export function availabilityFor(toolIds: string[], deps: AvailabilityDeps): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  for (const id of toolIds) result[id] = isToolAvailable(id, deps);
  return result;
}

/** Human-readable reason a tool is unavailable, or null when it is available. */
export function unavailableReason(toolId: string, deps: AvailabilityDeps): string | null {
  const needed = TOOL_DEPENDENCIES[toolId];
  if (!needed) return null;
  const missing = needed.filter((key) => !deps[key]);
  if (missing.length === 0) return null;
  return missing.join(', ');
}

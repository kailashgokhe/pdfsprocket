import { PDFDocument } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';

const optionsSchema = z.object({
  mode: z.enum(['ranges', 'every']).default('ranges'),
  ranges: z.string().max(400).optional(),
  every: z.number().int().min(1).max(200).optional(),
  filename: z.string().max(60).optional(),
});

type Options = z.infer<typeof optionsSchema>;

/** Parses "1-3,5,8-" into 1-based page indices. Returns [] on empty input. */
export function parsePageRanges(input: string, pageCount: number): number[][] {
  const groups: number[][] = [];
  const parts = input
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  for (const part of parts) {
    const match = /^(\d*)\s*-\s*(\d*)$/.exec(part) ?? /^(\d+)$/.exec(part);
    if (!match) {
      throw new AppError('VALIDATION_FAILED', `Invalid page range: "${part}". Use forms like 1-3, 5, or 8-.`);
    }

    if (match[0].includes('-')) {
      const rawStart = match[1] ?? '';
      const rawEnd = match[2] ?? '';
      const start = rawStart ? Number(rawStart) : 1;
      const end = rawEnd ? Number(rawEnd) : pageCount;
      if (start < 1 || end > pageCount || start > end) {
        throw new AppError('VALIDATION_FAILED', `Range "${part}" is outside 1-${pageCount}.`);
      }
      groups.push(range(start, end));
    } else {
      const page = Number(match[1]);
      if (page < 1 || page > pageCount) {
        throw new AppError('VALIDATION_FAILED', `Page ${page} is outside 1-${pageCount}.`);
      }
      groups.push([page]);
    }
  }

  return groups;
}

function range(start: number, end: number): number[] {
  const out: number[] = [];
  for (let i = start; i <= end; i += 1) out.push(i);
  return out;
}

export const splitPdf: ToolHandler = {
  descriptor: {
    id: 'split-pdf',
    title: 'Split PDF',
    summary: 'Separate one page or a whole set into independent PDF files.',
    category: 'organize',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = optionsSchema.parse(ctx.options) as Options;
    const file = ctx.files[0];
    if (!file) {
      throw new AppError('BAD_REQUEST', 'No file supplied.');
    }

    const source = await loadPdf(file);
    const pageCount = source.getPageCount();
    if (pageCount === 0) {
      throw new AppError('VALIDATION_FAILED', 'The PDF has no pages.');
    }

    const base = baseName(options.filename ?? file.filename);

    const groups: number[][] =
      options.mode === 'every'
        ? splitEvery(pageCount, options.every ?? 1)
        : parsePageRanges(options.ranges ?? `1-${pageCount}`, pageCount);

    if (groups.length === 0) {
      throw new AppError('VALIDATION_FAILED', 'Nothing to split.');
    }
    if (groups.length > 50) {
      throw new AppError('TOO_MANY_FILES', 'Splitting into more than 50 files is not supported.');
    }

    const files = [];
    for (const [index, group] of groups.entries()) {
      const out = await PDFDocument.create();
      const copied = await out.copyPages(
        source,
        group.map((page) => page - 1),
      );
      copied.forEach((page) => out.addPage(page));
      const bytes = await out.save({ useObjectStreams: true });
      const label = groups.length === 1 ? 'split' : `part-${String(index + 1).padStart(2, '0')}`;
      files.push({ filename: `${base}-${label}.pdf`, contentType: 'application/pdf', bytes });
    }

    return { files };
  },
};

function splitEvery(pageCount: number, size: number): number[][] {
  const groups: number[][] = [];
  for (let start = 1; start <= pageCount; start += size) {
    const end = Math.min(start + size - 1, pageCount);
    groups.push(range(start, end));
  }
  return groups;
}

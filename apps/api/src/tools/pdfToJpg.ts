import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';
import { requireBinary, run } from './bin/exec.js';
import { GHOSTSCRIPT, truncate } from './bin/bins.js';

const optionsSchema = z.object({
  dpi: z.number().int().min(72).max(400).default(150),
  quality: z.number().int().min(30).max(100).default(90),
  firstPage: z.number().int().min(1).optional(),
  lastPage: z.number().int().min(1).optional(),
  filename: z.string().max(60).optional(),
});

export const pdfToJpg: ToolHandler = {
  descriptor: {
    id: 'pdf-to-jpg',
    title: 'PDF to JPG',
    summary: 'Export each page of a PDF as a high-quality JPG image.',
    category: 'convert-from-pdf',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = optionsSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');

    const source = await loadPdf(file);
    const pageCount = source.getPageCount();
    if (pageCount === 0) throw new AppError('VALIDATION_FAILED', 'The PDF has no pages.');

    const first = options.firstPage ?? 1;
    const last = options.lastPage ?? pageCount;
    if (first > last || first > pageCount || last > pageCount) {
      throw new AppError('VALIDATION_FAILED', `Page range ${first}-${last} is outside 1-${pageCount}.`);
    }

    const gs = await requireBinary(GHOSTSCRIPT, 'PDF to JPG');
    const inPath = await ctx.workspace.write('input.pdf', file.bytes);
    const pattern = ctx.workspace.path('page-%03d.jpg');

    const args = [
      '-sDEVICE=jpeg',
      `-dJPEGQ=${options.quality}`,
      `-r${options.dpi}`,
      '-dNOPAUSE',
      '-dQUIET',
      '-dBATCH',
      '-dSAFER',
      `-dFirstPage=${first}`,
      `-dLastPage=${last}`,
      `-sOutputFile=${pattern}`,
      inPath,
    ];
    const result = await run(gs, args, { cwd: ctx.workspace.dir, timeoutMs: 240000 });
    if (result.code !== 0) {
      throw new AppError('PROCESSING_FAILED', `Conversion failed. ${truncate(result.stderr)}`);
    }

    const base = baseName(options.filename ?? file.filename);
    const files = [];
    for (let page = first; page <= last; page += 1) {
      const name = `page-${String(page).padStart(3, '0')}.jpg`;
      try {
        const bytes = await readFile(ctx.workspace.path(name));
        files.push({ filename: `${base}-${String(page).padStart(3, '0')}.jpg`, contentType: 'image/jpeg', bytes });
      } catch {
        // page produced no output — skip
      }
    }

    if (files.length === 0) {
      throw new AppError('PROCESSING_FAILED', 'No images were produced from this PDF.');
    }

    return { files };
  },
};

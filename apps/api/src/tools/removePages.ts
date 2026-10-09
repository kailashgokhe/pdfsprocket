import { PDFDocument } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';
import { parsePageList } from './pageRanges.js';

const optionsSchema = z.object({
  pages: z.string().min(1).max(400),
  filename: z.string().max(60).optional(),
});

export const removePages: ToolHandler = {
  descriptor: {
    id: 'remove-pages',
    title: 'Remove Pages',
    summary: 'Delete unwanted pages from a PDF and keep the rest in one file.',
    category: 'organize',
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

    const remove = new Set(parsePageList(options.pages, pageCount));
    const keep = [];
    for (let i = 0; i < pageCount; i += 1) {
      if (!remove.has(i + 1)) keep.push(i);
    }
    if (keep.length === 0) {
      throw new AppError('VALIDATION_FAILED', 'You cannot remove every page. At least one page must remain.');
    }
    if (remove.size === 0) {
      throw new AppError('VALIDATION_FAILED', 'No valid pages were listed for removal.');
    }

    const out = await PDFDocument.create();
    const copied = await out.copyPages(source, keep);
    copied.forEach((page) => out.addPage(page));
    const bytes = await out.save({ useObjectStreams: true });

    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-removed.pdf`, contentType: 'application/pdf', bytes }],
      warnings: [`Removed ${remove.size} of ${pageCount} pages.`],
    };
  },
};

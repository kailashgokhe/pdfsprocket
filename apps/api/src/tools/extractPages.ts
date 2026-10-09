import { PDFDocument } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';
import { parsePageList } from './pageRanges.js';

const optionsSchema = z.object({
  pages: z.string().min(1).max(400),
  filename: z.string().max(60).optional(),
});

export const extractPages: ToolHandler = {
  descriptor: {
    id: 'extract-pages',
    title: 'Extract Pages',
    summary: 'Pull selected pages out of a PDF into a new document.',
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

    const pages = parsePageList(options.pages, pageCount);
    if (pages.length === 0) {
      throw new AppError('VALIDATION_FAILED', 'No valid pages were selected.');
    }

    const out = await PDFDocument.create();
    const copied = await out.copyPages(source, pages.map((page) => page - 1));
    copied.forEach((page) => out.addPage(page));
    const bytes = await out.save({ useObjectStreams: true });

    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-extracted.pdf`, contentType: 'application/pdf', bytes }],
      warnings: pages.length === pageCount ? undefined : [`Extracted ${pages.length} of ${pageCount} pages.`],
    };
  },
};

import { PDFDocument } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';
import { parsePageOrder } from './pageRanges.js';

const optionsSchema = z.object({
  order: z.string().min(1).max(600),
  filename: z.string().max(60).optional(),
});

export const organizePdf: ToolHandler = {
  descriptor: {
    id: 'organize-pdf',
    title: 'Organize PDF',
    summary: 'Reorder the pages of a PDF into any sequence you want.',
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

    const order = parsePageOrder(options.order, pageCount);

    const out = await PDFDocument.create();
    const copied = await out.copyPages(source, order.map((page) => page - 1));
    copied.forEach((page) => out.addPage(page));
    const bytes = await out.save({ useObjectStreams: true });

    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-organized.pdf`, contentType: 'application/pdf', bytes }],
    };
  },
};

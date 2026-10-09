import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';

const POSITIONS = [
  'bottom-center',
  'bottom-right',
  'bottom-left',
  'top-center',
  'top-right',
  'top-left',
] as const;

const optionsSchema = z.object({
  position: z.enum(POSITIONS).default('bottom-center'),
  format: z.enum(['n', 'n-of-total']).default('n'),
  start: z.number().int().min(0).max(100000).default(1),
  fontSize: z.number().min(6).max(48).default(12),
  margin: z.number().min(8).max(120).default(32),
  filename: z.string().max(60).optional(),
});

export const pageNumbers: ToolHandler = {
  descriptor: {
    id: 'page-numbers',
    title: 'Add Page Numbers',
    summary: 'Stamp page numbers onto every page, with your chosen position and format.',
    category: 'edit',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = optionsSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');

    const doc = await loadPdf(file);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const pages = doc.getPages();
    const total = pages.length;

    pages.forEach((page, index) => {
      const label = options.format === 'n-of-total' ? `${options.start + index} of ${total}` : `${options.start + index}`;
      const { width, height } = page.getSize();
      const textWidth = font.widthOfTextAtSize(label, options.fontSize);
      const m = options.margin;
      const yBase = options.position.startsWith('bottom') ? m : height - m - options.fontSize;
      const x = options.position.endsWith('center')
        ? (width - textWidth) / 2
        : options.position.endsWith('right')
          ? width - textWidth - m
          : m;

      page.drawText(label, { x, y: yBase, size: options.fontSize, font, color: rgb(0.2, 0.2, 0.2) });
    });

    const bytes = await doc.save({ useObjectStreams: true });
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-numbered.pdf`, contentType: 'application/pdf', bytes }],
      warnings: [`Added page numbers to ${total} page(s).`],
    };
  },
};

import { StandardFonts, rgb } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';

const optionsSchema = z.object({
  signerName: z.string().min(1).max(60),
  page: z.union([z.literal('first'), z.literal('last'), z.number().int().min(1).max(10000)]).default('last'),
  position: z.enum(['bottom-left', 'bottom-right', 'top-left', 'top-right']).default('bottom-right'),
  dateStamp: z.boolean().default(true),
  fontSize: z.number().min(8).max(40).default(16),
  filename: z.string().max(60).optional(),
});

export const signPdf: ToolHandler = {
  descriptor: {
    id: 'sign-pdf',
    title: 'Sign PDF',
    summary: 'Add a typed signature (and optional date) to a PDF you own.',
    category: 'security',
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
    const pages = doc.getPages();
    if (pages.length === 0) throw new AppError('VALIDATION_FAILED', 'The PDF has no pages.');

    const index = options.page === 'first' ? 0 : options.page === 'last' ? pages.length - 1 : Math.min(options.page, pages.length) - 1;
    const page = pages[index]!;
    const { width, height } = page.getSize();

    const font = await doc.embedFont(StandardFonts.HelveticaOblique);
    const small = await doc.embedFont(StandardFonts.Helvetica);
    const dateText = options.dateStamp ? new Date().toISOString().slice(0, 10) : '';
    const nameWidth = font.widthOfTextAtSize(options.signerName, options.fontSize);
    const dateWidth = small.widthOfTextAtSize(dateText, options.fontSize - 5);
    const blockWidth = Math.max(nameWidth, dateWidth);

    const margin = 36;
    const x = options.position.endsWith('right') ? width - blockWidth - margin : margin;
    const baseY = options.position.startsWith('bottom') ? margin : height - margin - options.fontSize * 2;

    page.drawLine({
      start: { x, y: baseY + options.fontSize + 4 },
      end: { x: x + blockWidth, y: baseY + options.fontSize + 4 },
      thickness: 0.8,
      color: rgb(0.3, 0.3, 0.3),
    });
    page.drawText(options.signerName, { x, y: baseY, size: options.fontSize, font, color: rgb(0.05, 0.05, 0.4) });
    if (dateText) {
      page.drawText(dateText, { x, y: baseY - options.fontSize + 2, size: options.fontSize - 5, font: small, color: rgb(0.4, 0.4, 0.4) });
    }

    const bytes = await doc.save({ useObjectStreams: true });
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-signed.pdf`, contentType: 'application/pdf', bytes }],
      warnings: ['This is a visible typed signature, not a cryptographic digital signature.'],
    };
  },
};

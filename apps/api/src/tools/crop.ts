import { PDFDocument } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';

const optionsSchema = z.object({
  top: z.number().min(0).max(80).default(0),
  right: z.number().min(0).max(80).default(0),
  bottom: z.number().min(0).max(80).default(0),
  left: z.number().min(0).max(80).default(0),
  filename: z.string().max(60).optional(),
});

export const cropPdf: ToolHandler = {
  descriptor: {
    id: 'crop-pdf',
    title: 'Crop PDF',
    summary: 'Trim margins from every page by a percentage of each edge.',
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

    if (options.top + options.bottom + options.right + options.left === 0) {
      throw new AppError('VALIDATION_FAILED', 'Set at least one crop margin.');
    }

    const doc = await loadPdf(file);
    const pages = doc.getPages();

    pages.forEach((page) => {
      const { width, height } = page.getSize();
      const clipTop = (options.top / 100) * height;
      const clipBottom = (options.bottom / 100) * height;
      const clipLeft = (options.left / 100) * width;
      const clipRight = (options.right / 100) * width;

      const newWidth = width - clipLeft - clipRight;
      const newHeight = height - clipTop - clipBottom;
      if (newWidth <= 1 || newHeight <= 1) {
        throw new AppError('VALIDATION_FAILED', 'Crop margins are too large — nothing would remain.');
      }

      page.setCropBox(clipLeft, clipBottom, newWidth, newHeight);
    });

    const bytes = await doc.save({ useObjectStreams: true });
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-cropped.pdf`, contentType: 'application/pdf', bytes }],
      warnings: [`Cropped ${pages.length} page(s).`],
    };
  },
};

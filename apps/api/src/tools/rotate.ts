import { degrees } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';
import { parsePageRanges } from './split.js';

const optionsSchema = z.object({
  angle: z.union([z.literal(90), z.literal(180), z.literal(270)]).default(90),
  pages: z.string().max(400).optional(),
  filename: z.string().max(60).optional(),
});

type Options = z.infer<typeof optionsSchema>;

export const rotatePdf: ToolHandler = {
  descriptor: {
    id: 'rotate-pdf',
    title: 'Rotate PDF',
    summary: 'Rotate every page or only the ones you choose, by 90, 180 or 270 degrees.',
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

    const doc = await loadPdf(file);
    const pageCount = doc.getPageCount();
    if (pageCount === 0) {
      throw new AppError('VALIDATION_FAILED', 'The PDF has no pages.');
    }

    const selected = options.pages?.trim()
      ? new Set(parsePageRanges(options.pages, pageCount).flat())
      : new Set<number>();
    const rotateAll = selected.size === 0;

    let rotated = 0;
    for (let index = 0; index < pageCount; index += 1) {
      const pageNumber = index + 1;
      if (!rotateAll && !selected.has(pageNumber)) continue;
      const page = doc.getPage(index);
      page.setRotation(degrees((page.getRotation().angle + options.angle) % 360));
      rotated += 1;
    }

    if (rotated === 0) {
      throw new AppError('VALIDATION_FAILED', 'No matching pages to rotate.');
    }

    const bytes = await doc.save({ useObjectStreams: true });
    const base = baseName(options.filename ?? file.filename);

    return {
      files: [{ filename: `${base}-rotated.pdf`, contentType: 'application/pdf', bytes }],
      warnings: rotateAll ? undefined : [`Rotated ${rotated} of ${pageCount} pages.`],
    };
  },
};

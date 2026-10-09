import { degrees, PDFDocument, rgb, StandardFonts, type RGB } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';

const optionsSchema = z.object({
  text: z.string().min(1).max(80),
  position: z.enum(['center', 'tile']).default('center'),
  opacity: z.number().min(0.05).max(1).default(0.2),
  rotation: z.number().min(-90).max(90).default(-45),
  fontSize: z.number().min(8).max(160).default(48),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#e5322d'),
  filename: z.string().max(60).optional(),
});

function hexToRgb(hex: string): RGB {
  const value = hex.replace('#', '');
  return rgb(
    parseInt(value.slice(0, 2), 16) / 255,
    parseInt(value.slice(2, 4), 16) / 255,
    parseInt(value.slice(4, 6), 16) / 255,
  );
}

export const watermarkPdf: ToolHandler = {
  descriptor: {
    id: 'watermark-pdf',
    title: 'Watermark PDF',
    summary: 'Overlay a text watermark on every page, centred or tiled, with adjustable opacity.',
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
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const color = hexToRgb(options.color);
    const pages = doc.getPages();

    for (const page of pages) {
      const { width, height } = page.getSize();
      const textWidth = font.widthOfTextAtSize(options.text, options.fontSize);

      if (options.position === 'center') {
        page.drawText(options.text, {
          x: (width - textWidth) / 2,
          y: height / 2 - options.fontSize / 3,
          size: options.fontSize,
          font,
          color,
          opacity: options.opacity,
          rotate: degrees(options.rotation),
        });
      } else {
        const stepX = textWidth + options.fontSize * 3;
        const stepY = options.fontSize * 4;
        const diagonal = Math.hypot(width, height);
        for (let y = -stepY; y < height + stepY; y += stepY) {
          for (let x = -stepX; x < width + stepX; x += stepX) {
            page.drawText(options.text, {
              x,
              y,
              size: options.fontSize,
              font,
              color,
              opacity: options.opacity,
              rotate: degrees(options.rotation),
            });
          }
        }
        void diagonal;
      }
    }

    const bytes = await doc.save({ useObjectStreams: true });
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-watermarked.pdf`, contentType: 'application/pdf', bytes }],
      warnings: [`Watermarked ${pages.length} page(s).`],
    };
  },
};

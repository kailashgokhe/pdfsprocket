import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type RGB } from 'pdf-lib';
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

// Helvetica metrics per 1pt of font size: glyphs run from the descent below
// the baseline to the ascent above it. Using the real band keeps both the fit
// check and the vertical centring accurate.
export const WATERMARK_ASCENT = 0.718;
export const WATERMARK_DESCENT = 0.207;

export interface CenteredWatermarkLayout {
  /** Font size after auto-fitting long text to the page. */
  size: number;
  /** drawText x coordinate. */
  x: number;
  /** drawText y coordinate. */
  y: number;
  textWidth: number;
  textHeight: number;
  /** The four corners of the rotated glyph box, in page coordinates. */
  corners: Array<[number, number]>;
}

/**
 * Shrinks the text until its rotated bounding box fits inside the page (minus
 * a padding margin) and returns the drawText origin that centres the visible
 * glyph band on the page. Without this, long names are clipped at the edges.
 */
export function computeCenteredWatermark(
  font: PDFFont,
  text: string,
  requestedSize: number,
  pageWidth: number,
  pageHeight: number,
  rotationDeg: number,
  padding = 24,
): CenteredWatermarkLayout {
  const radians = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const maxWidth = Math.max(24, pageWidth - padding * 2);
  const maxHeight = Math.max(24, pageHeight - padding * 2);

  let size = requestedSize;
  let textWidth = font.widthOfTextAtSize(text, size);
  let textHeight = (WATERMARK_ASCENT + WATERMARK_DESCENT) * size;

  const fits = () => {
    const boxWidth = Math.abs(textWidth * cos) + Math.abs(textHeight * sin);
    const boxHeight = Math.abs(textWidth * sin) + Math.abs(textHeight * cos);
    return boxWidth <= maxWidth && boxHeight <= maxHeight;
  };

  for (let step = 0; step < 64 && !fits(); step++) {
    size = Math.max(4, size * 0.94);
    textWidth = font.widthOfTextAtSize(text, size);
    textHeight = (WATERMARK_ASCENT + WATERMARK_DESCENT) * size;
    if (size === 4) break;
  }

  // A point (px, py) in text space maps to:
  //   X = px*cos - py*sin + x,  Y = px*sin + py*cos + y
  // Solve for (x, y) given px = textWidth/2 and the vertical centre of the
  // glyph band, py = (ascent - descent)/2 * size.
  const anchorY = ((WATERMARK_ASCENT - WATERMARK_DESCENT) / 2) * size;
  const x = pageWidth / 2 - (textWidth / 2) * cos + anchorY * sin;
  const y = pageHeight / 2 - (textWidth / 2) * sin - anchorY * cos;

  const corners: Array<[number, number]> = [
    [0, -WATERMARK_DESCENT * size],
    [textWidth, -WATERMARK_DESCENT * size],
    [0, WATERMARK_ASCENT * size],
    [textWidth, WATERMARK_ASCENT * size],
  ].map(([px, py]) => [px! * cos - py! * sin + x, px! * sin + py! * cos + y] as [number, number]);

  return { size, x, y, textWidth, textHeight, corners };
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
      const layout = computeCenteredWatermark(
        font,
        options.text,
        options.fontSize,
        width,
        height,
        options.rotation,
      );

      if (options.position === 'center') {
        page.drawText(options.text, {
          x: layout.x,
          y: layout.y,
          size: layout.size,
          font,
          color,
          opacity: options.opacity,
          rotate: degrees(options.rotation),
        });
      } else {
        const stepX = layout.textWidth + layout.size * 3;
        const stepY = layout.size * 4;
        for (let y = -stepY; y < height + stepY; y += stepY) {
          for (let x = -stepX; x < width + stepX; x += stepX) {
            page.drawText(options.text, {
              x,
              y,
              size: layout.size,
              font,
              color,
              opacity: options.opacity,
              rotate: degrees(options.rotation),
            });
          }
        }
      }
    }

    const bytes = await doc.save({ useObjectStreams: true });
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-watermarked.pdf`, contentType: 'application/pdf', bytes }],
      warnings: [`Watermarked ${pages.length} page(s).`],
    };
  },
};

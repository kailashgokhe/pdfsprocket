import { PDFDocument } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult, type UploadedFile } from '@pdfsprocket/core';
import { baseName } from './pdf.js';

const PAGE_SIZES = {
  a4: [595.28, 841.89],
  letter: [612, 792],
} as const;

export const imageOptionsSchema = z.object({
  pageSize: z.enum(['fit', 'a4', 'letter']).default('fit'),
  orientation: z.enum(['auto', 'portrait', 'landscape']).default('auto'),
  margin: z.number().min(0).max(120).default(24),
  filename: z.string().max(60).optional(),
});

async function embed(doc: PDFDocument, bytes: Uint8Array, filename: string) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return doc.embedJpg(bytes);
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return doc.embedPng(bytes);
  throw new AppError('VALIDATION_FAILED', `"${filename}" is not a valid JPG or PNG image.`);
}

export function makeImagesToPdfTool(id: 'jpg-to-pdf' | 'png-to-pdf'): ToolHandler {
  const label = id === 'jpg-to-pdf' ? 'JPG' : 'PNG';
  return {
    descriptor: {
      id,
      title: `Convert ${label} to PDF`,
      summary: `Turn one or more ${label} images into a single PDF, in the order you choose.`,
      category: 'convert-to-pdf',
      minFiles: 1,
      maxFiles: 30,
      maxBytesPerFile: 50 * 1024 * 1024,
      optionsSchema: imageOptionsSchema,
    },

    async run(ctx): Promise<ToolResult> {
      const options = imageOptionsSchema.parse(ctx.options);
      if (ctx.files.length === 0) throw new AppError('BAD_REQUEST', 'Add at least one image.');

      const doc = await PDFDocument.create();
      for (const file of ctx.files) {
        const image = await embed(doc, file.bytes, file.filename);
        const { width, height } = image.scale(1);

        if (options.pageSize === 'fit') {
          const m = options.margin;
          const page = doc.addPage([width + m * 2, height + m * 2]);
          page.drawImage(image, { x: m, y: m, width, height });
          continue;
        }

        const [pw, ph] = PAGE_SIZES[options.pageSize];
        const landscape =
          options.orientation === 'landscape' ||
          (options.orientation === 'auto' && width > height);
        const pageW = landscape ? ph : pw;
        const pageH = landscape ? pw : ph;
        const page = doc.addPage([pageW, pageH]);

        const availW = pageW - options.margin * 2;
        const availH = pageH - options.margin * 2;
        const scale = Math.min(availW / width, availH / height, 1);
        const drawW = width * scale;
        const drawH = height * scale;
        page.drawImage(image, {
          x: (pageW - drawW) / 2,
          y: (pageH - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }

      const bytes = await doc.save({ useObjectStreams: true });
      const outputName = baseName(options.filename ?? ctx.files[0]?.filename ?? 'images');
      return {
        files: [{ filename: `${outputName}.pdf`, contentType: 'application/pdf', bytes }],
      };
    },
  };
}

export type { UploadedFile };

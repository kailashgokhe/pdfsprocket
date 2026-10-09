import { PDFDocument } from 'pdf-lib';
import { z } from 'zod';
import type { ToolHandler, ToolResult } from '@pdfsprocket/core';
import { baseName, loadAll } from './pdf.js';

const optionsSchema = z.object({
  filename: z.string().max(60).optional(),
});

export const mergePdf: ToolHandler = {
  descriptor: {
    id: 'merge-pdf',
    title: 'Merge PDF',
    summary: 'Combine multiple PDFs into a single document, in the order you choose.',
    category: 'organize',
    minFiles: 2,
    maxFiles: 20,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const parsed = optionsSchema.parse(ctx.options) as z.infer<typeof optionsSchema>;
    const sources = await loadAll(ctx.files);

    const merged = await PDFDocument.create();
    let copied = 0;
    for (const doc of sources) {
      const pages = await merged.copyPages(doc, doc.getPageIndices());
      for (const page of pages) {
        merged.addPage(page);
        copied += 1;
      }
    }

    if (copied === 0) {
      return { files: [], warnings: ['No pages found in the supplied files.'] };
    }

    const bytes = await merged.save({ useObjectStreams: true });
    const name = baseName(parsed.filename ?? ctx.files[0]?.filename ?? 'merged');

    return {
      files: [{ filename: `${name}-merged.pdf`, contentType: 'application/pdf', bytes }],
      warnings: sources.length !== ctx.files.length ? ['Some files were skipped.'] : undefined,
    };
  },
};

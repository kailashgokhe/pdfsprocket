import { PDFDocument } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';

const optionsSchema = z.object({
  filename: z.string().max(60).optional(),
});

export const flattenPdf: ToolHandler = {
  descriptor: {
    id: 'flatten-pdf',
    title: 'Flatten PDF',
    summary: 'Bake interactive form fields and annotations into the page so they cannot be changed.',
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
    const warnings: string[] = [];

    const form = doc.getForm();
    const fields = form.getFields();
    if (fields.length === 0) {
      warnings.push('No form fields were found — the file was copied unchanged.');
    } else {
      form.flatten();
      warnings.push(`Flattened ${fields.length} form field(s).`);
    }

    const bytes = await doc.save({ useObjectStreams: true });
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-flattened.pdf`, contentType: 'application/pdf', bytes }],
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  },
};

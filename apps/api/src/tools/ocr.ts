import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { assertPdf, baseName } from './pdf.js';
import { requireBinary, run } from './bin/exec.js';
import { OCRMYPDF, truncate } from './bin/bins.js';

const optionsSchema = z.object({
  language: z.enum(['eng', 'hin', 'spa', 'por', 'fra', 'deu', 'ara']).default('eng'),
  deskew: z.boolean().default(true),
  filename: z.string().max(60).optional(),
});

export const ocrPdf: ToolHandler = {
  descriptor: {
    id: 'ocr-pdf',
    title: 'OCR PDF',
    summary: 'Make a scanned PDF searchable and selectable by adding a text layer.',
    category: 'optimize',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = optionsSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');
    assertPdf(file);

    const ocrmypdf = await requireBinary(OCRMYPDF, 'OCR PDF');
    const inPath = await ctx.workspace.write('input.pdf', file.bytes);
    const outPath = ctx.workspace.path('output.pdf');
    const args = ['--skip-text', '-l', options.language];
    if (options.deskew) args.push('--deskew');
    args.push(inPath, outPath);

    const result = await run(ocrmypdf, args, { cwd: ctx.workspace.dir, timeoutMs: 600000 });
    if (result.code !== 0) {
      throw new AppError('PROCESSING_FAILED', `OCR failed. ${truncate(result.stderr)}`);
    }

    const bytes = await readFile(outPath);
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-ocr.pdf`, contentType: 'application/pdf', bytes }],
      warnings: ['Added a searchable text layer. OCR accuracy depends on scan quality.'],
    };
  },
};

import { readFile, stat } from 'node:fs/promises';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { assertPdf, baseName } from './pdf.js';
import { requireBinary, run } from './bin/exec.js';
import { GHOSTSCRIPT, truncate } from './bin/bins.js';

const optionsSchema = z.object({
  level: z.enum(['low', 'recommended', 'high']).default('recommended'),
  filename: z.string().max(60).optional(),
});

const PRESET = { low: '/screen', recommended: '/ebook', high: '/printer' } as const;

export const compressPdf: ToolHandler = {
  descriptor: {
    id: 'compress-pdf',
    title: 'Compress PDF',
    summary: 'Shrink a PDF for email or the web while keeping it readable.',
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

    const gs = await requireBinary(GHOSTSCRIPT, 'Compress PDF');
    const inPath = await ctx.workspace.write('input.pdf', file.bytes);
    const outPath = ctx.workspace.path('output.pdf');

    const result = await run(
      gs,
      [
        '-sDEVICE=pdfwrite',
        '-dCompatibilityLevel=1.4',
        `-dPDFSETTINGS=${PRESET[options.level]}`,
        '-dNOPAUSE',
        '-dQUIET',
        '-dBATCH',
        '-dSAFER',
        '-dDetectDuplicateImages=true',
        `-sOutputFile=${outPath}`,
        inPath,
      ],
      { cwd: ctx.workspace.dir, timeoutMs: 180000 },
    );
    if (result.code !== 0) {
      throw new AppError('PROCESSING_FAILED', `Compression failed. ${truncate(result.stderr)}`);
    }

    const bytes = await readFile(outPath);
    const before = (await stat(inPath)).size;
    const after = bytes.length;
    const ratio = before > 0 ? Math.round((1 - after / before) * 100) : 0;

    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-compressed.pdf`, contentType: 'application/pdf', bytes }],
      warnings: [
        ratio > 0
          ? `Reduced size by ${ratio}% (${Math.round(before / 1024)} KB → ${Math.round(after / 1024)} KB).`
          : 'This PDF was already well optimised; the file size did not shrink.',
      ],
    };
  },
};

import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { assertPdf, baseName } from './pdf.js';
import { requireBinary, run } from './bin/exec.js';
import { GHOSTSCRIPT, truncate } from './bin/bins.js';

const optionsSchema = z.object({
  conformance: z.enum(['pdfa-1b', 'pdfa-2b']).default('pdfa-2b'),
  filename: z.string().max(60).optional(),
});

export const pdfToPdfa: ToolHandler = {
  descriptor: {
    id: 'pdf-to-pdfa',
    title: 'PDF to PDF/A',
    summary: 'Convert a PDF into the PDF/A archival format for long-term preservation.',
    category: 'convert-from-pdf',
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

    const gs = await requireBinary(GHOSTSCRIPT, 'PDF to PDF/A');
    const inPath = await ctx.workspace.write('input.pdf', file.bytes);
    const outPath = ctx.workspace.path('output.pdf');
    const level = options.conformance === 'pdfa-1b' ? '1' : '2';

    const result = await run(
      gs,
      [
        '-dPDFA=' + level,
        '-dBATCH',
        '-dNOPAUSE',
        '-dQUIET',
        '-dSAFER',
        '-dPDFACompatibilityPolicy=1',
        '-sColorConversionStrategy=RGB',
        '-sDEVICE=pdfwrite',
        `-sOutputFile=${outPath}`,
        inPath,
      ],
      { cwd: ctx.workspace.dir, timeoutMs: 180000 },
    );
    if (result.code !== 0) {
      throw new AppError('PROCESSING_FAILED', `PDF/A conversion failed. ${truncate(result.stderr)}`);
    }

    const bytes = await readFile(outPath);
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-pdfa.pdf`, contentType: 'application/pdf', bytes }],
      warnings: [`Converted to PDF/A-${level}b.`],
    };
  },
};

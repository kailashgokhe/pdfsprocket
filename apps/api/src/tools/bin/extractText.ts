import { readFile } from 'node:fs/promises';
import { AppError, type ToolContext, type UploadedFile } from '@pdfsprocket/core';
import { requireBinary, run } from './exec.js';
import { GHOSTSCRIPT } from './bins.js';

/** Extracts the text layer of a PDF using Ghostscript's txtwrite device. */
export async function extractText(ctx: ToolContext, file: UploadedFile, timeoutMs = 120000): Promise<string> {
  const gs = await requireBinary(GHOSTSCRIPT, 'AI tools (text extraction)');
  const inPath = await ctx.workspace.write('input.pdf', file.bytes);
  const outPath = ctx.workspace.path('text.txt');
  const result = await run(
    gs,
    ['-sDEVICE=txtwrite', '-dNOPAUSE', '-dQUIET', '-dBATCH', '-dSAFER', `-sOutputFile=${outPath}`, inPath],
    { cwd: ctx.workspace.dir, timeoutMs },
  );
  if (result.code !== 0) {
    throw new AppError('PROCESSING_FAILED', 'Could not read the text from this PDF.');
  }
  try {
    return await readFile(outPath, 'utf8');
  } catch {
    throw new AppError('VALIDATION_FAILED', 'No extractable text was found. Run OCR first, then try again.');
  }
}

import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { extractText } from './bin/extractText.js';

const optionsSchema = z.object({
  filename: z.string().max(60).optional(),
});

export const comparePdf: ToolHandler = {
  descriptor: {
    id: 'compare-pdf',
    title: 'Compare PDF',
    summary: 'Find the textual differences between two PDFs and download a change report.',
    category: 'security',
    minFiles: 2,
    maxFiles: 2,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema,
  },

  async run(ctx): Promise<ToolResult> {
    optionsSchema.parse(ctx.options);
    const [a, b] = ctx.files;
    if (!a || !b) throw new AppError('BAD_REQUEST', 'Two PDFs are required.');

    const left = await extractText(ctx, a);
    const right = await extractText(ctx, b);
    const report = diffLines(a.filename, left, b.filename, right);

    return {
      files: [
        {
          filename: 'comparison-report.txt',
          contentType: 'text/plain; charset=utf-8',
          bytes: Buffer.from(report, 'utf8'),
        },
      ],
      warnings: ['This compares the text content of the two documents.'],
    };
  },
};

function significantLines(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function diffLines(nameA: string, textA: string, nameB: string, textB: string): string {
  const a = significantLines(textA);
  const b = significantLines(textB);
  const setB = new Set(b);
  const setA = new Set(a);
  const removed = a.filter((line) => !setB.has(line));
  const added = b.filter((line) => !setA.has(line));
  const common = a.filter((line) => setB.has(line)).length;

  const out: string[] = [];
  out.push(`Comparison report`);
  out.push(`A: ${nameA}  (${a.length} lines)`);
  out.push(`B: ${nameB}  (${b.length} lines)`);
  out.push(`Unchanged: ${common} lines`);
  out.push(`Removed: ${removed.length} lines`);
  out.push(`Added: ${added.length} lines`);
  out.push('');
  if (removed.length > 0) {
    out.push(`--- Only in A (${nameA}) ---`);
    removed.slice(0, 400).forEach((line) => out.push(`- ${line}`));
    out.push('');
  }
  if (added.length > 0) {
    out.push(`+++ Only in B (${nameB}) +++`);
    added.slice(0, 400).forEach((line) => out.push(`+ ${line}`));
    out.push('');
  }
  if (removed.length === 0 && added.length === 0) {
    out.push('No textual differences were found.');
  }
  return out.join('\n');
}

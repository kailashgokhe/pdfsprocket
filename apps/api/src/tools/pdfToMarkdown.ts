import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName } from './pdf.js';
import { extractText } from './bin/extractText.js';

const optionsSchema = z.object({
  filename: z.string().max(60).optional(),
});

export const pdfToMarkdown: ToolHandler = {
  descriptor: {
    id: 'pdf-to-markdown',
    title: 'PDF to Markdown',
    summary: 'Extract a PDF’s text into a clean Markdown file for notes and wikis.',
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

    const raw = await extractText(ctx, file);
    const markdown = toMarkdown(raw);
    if (markdown.trim().length === 0) {
      throw new AppError('VALIDATION_FAILED', 'No extractable text was found. Run OCR first for scanned PDFs.');
    }

    return {
      files: [
        {
          filename: `${baseName(options.filename ?? file.filename)}.md`,
          contentType: 'text/markdown; charset=utf-8',
          bytes: Buffer.from(markdown, 'utf8'),
        },
      ],
    };
  },
};

export function toMarkdown(text: string): string {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\f/g, '\n\n');
  const lines = normalized.split('\n');
  const blocks: string[] = [];
  let paragraph: string[] = [];

  const flush = () => {
    if (paragraph.length > 0) {
      blocks.push(paragraph.join(' ').replace(/\s+/g, ' ').trim());
      paragraph = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length === 0) {
      flush();
      continue;
    }
    if (/^\s*[•▪‣·*-]\s+/.test(line)) {
      flush();
      blocks.push(`- ${trimmed.replace(/^\s*[•▪‣·*-]\s+/, '')}`);
      continue;
    }
    paragraph.push(trimmed);
  }
  flush();

  return blocks.join('\n\n').concat('\n');
}

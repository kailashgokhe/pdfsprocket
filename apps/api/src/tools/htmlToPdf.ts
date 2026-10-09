import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName } from './pdf.js';

const optionsSchema = z.object({
  format: z.enum(['a4', 'letter']).default('a4'),
  landscape: z.boolean().default(false),
  printBackground: z.boolean().default(true),
  filename: z.string().max(60).optional(),
});

interface PuppeteerLikePage {
  setContent(html: string, options: { waitUntil: string }): Promise<void>;
  pdf(options: Record<string, unknown>): Promise<Uint8Array>;
}
interface PuppeteerLikeBrowser {
  newPage(): Promise<PuppeteerLikePage>;
  close(): Promise<void>;
}
interface PuppeteerLike {
  launch(options: { headless: boolean; args?: string[] }): Promise<PuppeteerLikeBrowser>;
}

async function loadPuppeteer(): Promise<PuppeteerLike | null> {
  const moduleNames = ['puppeteer', 'puppeteer-core', '@puppeteer/browsers'];
  for (const name of moduleNames) {
    try {
      const mod = (await import(name)) as { default?: PuppeteerLike } & Partial<PuppeteerLike>;
      const browser = (mod.default ?? mod) as PuppeteerLike;
      if (browser && typeof browser.launch === 'function') return browser;
    } catch {
      // try next
    }
  }
  return null;
}

export const htmlToPdf: ToolHandler = {
  descriptor: {
    id: 'html-to-pdf',
    title: 'HTML to PDF',
    summary: 'Render an HTML file or snippet into a polished PDF document.',
    category: 'convert-to-pdf',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 20 * 1024 * 1024,
    optionsSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = optionsSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');

    const html = Buffer.from(file.bytes).toString('utf8');
    if (!/[<>]/.test(html)) {
      throw new AppError('VALIDATION_FAILED', 'That does not look like HTML.');
    }

    const puppeteer = await loadPuppeteer();
    if (!puppeteer) {
      throw new AppError('TOOL_UNAVAILABLE', 'HTML to PDF is not available on this server right now.');
    }

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      const bytes = await page.pdf({
        format: options.format,
        landscape: options.landscape,
        printBackground: options.printBackground,
        margin: { top: '12mm', bottom: '12mm', left: '12mm', right: '12mm' },
      });
      return {
        files: [{ filename: `${baseName(options.filename ?? file.filename)}.pdf`, contentType: 'application/pdf', bytes }],
      };
    } finally {
      await browser.close().catch(() => undefined);
    }
  },
};

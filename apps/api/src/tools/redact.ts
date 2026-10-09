import { readFile } from 'node:fs/promises';
import { PDFDocument, rgb } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';
import { requireBinary, run } from './bin/exec.js';
import { GHOSTSCRIPT, truncate } from './bin/bins.js';

const optionsSchema = z.object({
  regions: z.string().min(1).max(2000),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#000000'),
  dpi: z.number().int().min(120).max(300).default(200),
  filename: z.string().max(60).optional(),
});

interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Regions are "x,y,w,h" percentages (top-left origin), separated by ";". */
export function parseRegions(input: string): Region[] {
  const regions: Region[] = [];
  for (const part of input.split(';').map((p) => p.trim()).filter(Boolean)) {
    const nums = part.split(',').map((n) => Number(n.trim()));
    if (nums.length !== 4 || nums.some((n) => !Number.isFinite(n))) {
      throw new AppError('VALIDATION_FAILED', `Invalid region "${part}". Use "x,y,w,h" in percent, e.g. "10,20,30,5".`);
    }
    const [x, y, w, h] = nums as [number, number, number, number];
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 100 || y + h > 100) {
      throw new AppError('VALIDATION_FAILED', `Region "${part}" must be within 0-100%.`);
    }
    regions.push({ x, y, w, h });
  }
  if (regions.length === 0) {
    throw new AppError('VALIDATION_FAILED', 'Add at least one region to redact.');
  }
  return regions;
}

export const redactPdf: ToolHandler = {
  descriptor: {
    id: 'redact-pdf',
    title: 'Redact PDF',
    summary: 'Permanently remove sensitive content — pages are flattened so hidden text cannot be recovered.',
    category: 'security',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = optionsSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');

    const source = await loadPdf(file);
    const pageCount = source.getPageCount();
    if (pageCount === 0) throw new AppError('VALIDATION_FAILED', 'The PDF has no pages.');
    const regions = parseRegions(options.regions);

    const gs = await requireBinary(GHOSTSCRIPT, 'Redact PDF');
    const inPath = await ctx.workspace.write('input.pdf', file.bytes);
    const pattern = ctx.workspace.path('page-%03d.png');
    const result = await run(
      gs,
      ['-sDEVICE=png16m', `-r${options.dpi}`, '-dNOPAUSE', '-dQUIET', '-dBATCH', '-dSAFER', `-sOutputFile=${pattern}`, inPath],
      { cwd: ctx.workspace.dir, timeoutMs: 300000 },
    );
    if (result.code !== 0) {
      throw new AppError('PROCESSING_FAILED', `Redaction failed. ${truncate(result.stderr)}`);
    }

    const { red, green, blue } = hexToRgb(options.color);
    const out = await PDFDocument.create();
    for (let page = 1; page <= pageCount; page += 1) {
      const png = await readFile(ctx.workspace.path(`page-${String(page).padStart(3, '0')}.png`));
      const image = await out.embedPng(png);
      const width = (image.width * 72) / options.dpi;
      const height = (image.height * 72) / options.dpi;
      const pdfPage = out.addPage([width, height]);
      pdfPage.drawImage(image, { x: 0, y: 0, width, height });
      for (const region of regions) {
        pdfPage.drawRectangle({
          x: (region.x / 100) * width,
          y: height - ((region.y + region.h) / 100) * height,
          width: (region.w / 100) * width,
          height: (region.h / 100) * height,
          color: rgb(red, green, blue),
        });
      }
    }

    const bytes = await out.save({ useObjectStreams: true });
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-redacted.pdf`, contentType: 'application/pdf', bytes }],
      warnings: ['Pages were flattened to images and the marked areas blacked out, so the original text can no longer be extracted.'],
    };
  },
};

function hexToRgb(hex: string): { red: number; green: number; blue: number } {
  const value = hex.replace('#', '');
  return {
    red: parseInt(value.slice(0, 2), 16) / 255,
    green: parseInt(value.slice(2, 4), 16) / 255,
    blue: parseInt(value.slice(4, 6), 16) / 255,
  };
}

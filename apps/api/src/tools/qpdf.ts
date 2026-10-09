import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { assertPdf, baseName } from './pdf.js';
import { requireBinary, run } from './bin/exec.js';
import { QPDF, truncate } from './bin/bins.js';

const repairSchema = z.object({
  filename: z.string().max(60).optional(),
});

export const repairPdf: ToolHandler = {
  descriptor: {
    id: 'repair-pdf',
    title: 'Repair PDF',
    summary: 'Rebuild a damaged or corrupt PDF and recover as much of its content as possible.',
    category: 'optimize',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema: repairSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = repairSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');
    assertPdf(file);

    const qpdf = await requireBinary(QPDF, 'Repair PDF');
    const inPath = await ctx.workspace.write('input.pdf', file.bytes);
    const outPath = ctx.workspace.path('repaired.pdf');
    const result = await run(qpdf, [inPath, outPath], { cwd: ctx.workspace.dir, timeoutMs: 120000 });
    if (result.code !== 0) {
      throw new AppError('PROCESSING_FAILED', `Repair failed. ${truncate(result.stderr)}`);
    }

    const bytes = await readFile(outPath);
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-repaired.pdf`, contentType: 'application/pdf', bytes }],
      warnings: ['Rebuilt the PDF structure with qpdf.'],
    };
  },
};

const protectSchema = z.object({
  userPassword: z.string().max(128).optional(),
  ownerPassword: z.string().min(1).max(128),
  allowPrinting: z.boolean().default(true),
  allowCopying: z.boolean().default(true),
  allowModifying: z.boolean().default(false),
  filename: z.string().max(60).optional(),
});

export const protectPdf: ToolHandler = {
  descriptor: {
    id: 'protect-pdf',
    title: 'Protect PDF',
    summary: 'Add AES-256 password protection and control printing, copying and editing.',
    category: 'security',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema: protectSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = protectSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');
    assertPdf(file);

    const qpdf = await requireBinary(QPDF, 'Protect PDF');
    const inPath = await ctx.workspace.write('input.pdf', file.bytes);
    const outPath = ctx.workspace.path('protected.pdf');
    const args = [
      '--encrypt',
      options.userPassword ?? '',
      options.ownerPassword,
      '256',
      '--print=' + (options.allowPrinting ? 'full' : 'none'),
      '--modify=' + (options.allowModifying ? 'all' : 'none'),
      '--extract=' + (options.allowCopying ? 'y' : 'n'),
      '--',
      inPath,
      outPath,
    ];
    const result = await run(qpdf, args, { cwd: ctx.workspace.dir, timeoutMs: 120000 });
    if (result.code !== 0) {
      throw new AppError('PROCESSING_FAILED', `Encryption failed. ${truncate(result.stderr)}`);
    }

    const bytes = await readFile(outPath);
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-protected.pdf`, contentType: 'application/pdf', bytes }],
      warnings: [options.userPassword ? 'The PDF now requires the user password to open.' : 'The PDF now requires the owner password to change permissions.'],
    };
  },
};

const unlockSchema = z.object({
  password: z.string().max(128).optional(),
  filename: z.string().max(60).optional(),
});

export const unlockPdf: ToolHandler = {
  descriptor: {
    id: 'unlock-pdf',
    title: 'Unlock PDF',
    summary: 'Remove password protection from a PDF you own by supplying the password.',
    category: 'security',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema: unlockSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = unlockSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');
    assertPdf(file);

    const qpdf = await requireBinary(QPDF, 'Unlock PDF');
    const inPath = await ctx.workspace.write('input.pdf', file.bytes);
    const outPath = ctx.workspace.path('unlocked.pdf');
    const args = [options.password ? `--password=${options.password}` : '--password=', '--decrypt', inPath, outPath];
    const result = await run(qpdf, args, { cwd: ctx.workspace.dir, timeoutMs: 120000 });
    if (result.code !== 0) {
      const message = /invalid password/i.test(result.stderr)
        ? 'The password is incorrect.'
        : `Could not remove protection. ${truncate(result.stderr)}`;
      throw new AppError('VALIDATION_FAILED', message);
    }

    const bytes = await readFile(outPath);
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-unlocked.pdf`, contentType: 'application/pdf', bytes }],
    };
  },
};

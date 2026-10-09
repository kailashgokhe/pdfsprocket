import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName } from './pdf.js';
import { requireBinary, run } from './bin/exec.js';
import { SOFFICE, truncate } from './bin/bins.js';

const optionsSchema = z.object({
  filename: z.string().max(60).optional(),
});

export interface OfficeToolConfig {
  id: 'word-to-pdf' | 'excel-to-pdf' | 'powerpoint-to-pdf';
  title: string;
  summary: string;
  extension: string;
  accept: string;
}

export function makeOfficeToPdfTool(config: OfficeToolConfig): ToolHandler {
  return {
    descriptor: {
      id: config.id,
      title: config.title,
      summary: config.summary,
      category: 'convert-to-pdf',
      minFiles: 1,
      maxFiles: 1,
      maxBytesPerFile: 50 * 1024 * 1024,
      optionsSchema,
    },

    async run(ctx): Promise<ToolResult> {
      const options = optionsSchema.parse(ctx.options);
      const file = ctx.files[0];
      if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');

      const soffice = await requireBinary(SOFFICE, config.title);
      const inputName = `input${config.extension}`;
      const inPath = await ctx.workspace.write(inputName, file.bytes);
      const profile = pathToFileURL(join(ctx.workspace.dir, 'lo-profile')).href;

      const result = await run(
        soffice,
        [
          `-env:UserInstallation=${profile}`,
          '--headless',
          '--norestore',
          '--nolockcheck',
          '--nodefault',
          '--nofirststartwizard',
          '--convert-to',
          'pdf',
          '--outdir',
          ctx.workspace.dir,
          inPath,
        ],
        { cwd: ctx.workspace.dir, timeoutMs: 180000 },
      );
      if (result.code !== 0) {
        throw new AppError('PROCESSING_FAILED', `Conversion failed. ${truncate(result.stderr)}`);
      }

      let bytes: Buffer;
      try {
        bytes = await readFile(ctx.workspace.path('input.pdf'));
      } catch (cause) {
        throw new AppError('PROCESSING_FAILED', 'LibreOffice could not convert this file. It may be corrupt or unsupported.', { cause });
      }

      return {
        files: [{ filename: `${baseName(options.filename ?? file.filename)}.pdf`, contentType: 'application/pdf', bytes }],
      };
    },
  };
}

import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { assertPdf, baseName } from './pdf.js';
import { requireBinary, run } from './bin/exec.js';
import { GHOSTSCRIPT, truncate } from './bin/bins.js';

const optionsSchema = z.object({
  level: z.enum(['low', 'recommended', 'high']).default('recommended'),
  filename: z.string().max(60).optional(),
});

type Level = z.infer<typeof optionsSchema>['level'];
type Preset = 'screen' | 'ebook' | 'printer';

interface Strategy {
  preset: Preset;
  extra: string[];
}

/**
 * Ghostscript passes existing JPEG/JPX images through untouched by default,
 * so a scanned PDF whose images are already 150 dpi used to come back the same
 * size ("already optimised"). Forcing re-encoding is what actually shrinks it.
 */
const REENCODE_IMAGES = [
  '-dPassThroughJPEGImages=false',
  '-dPassThroughJPXImages=false',
  '-dAutoFilterColorImages=false',
  '-dColorImageFilter=/DCTEncode',
  '-dAutoFilterGrayImages=false',
  '-dGrayImageFilter=/DCTEncode',
];

function downsample(dpi: number): string[] {
  return [
    '-dDownsampleColorImages=true',
    '-dDownsampleGrayImages=true',
    '-dDownsampleMonoImages=true',
    `-dColorImageResolution=${dpi}`,
    `-dGrayImageResolution=${dpi}`,
    '-dMonoImageResolution=300',
    '-dColorImageDownsampleType=/Bicubic',
    '-dGrayImageDownsampleType=/Bicubic',
    '-dMonoImageDownsampleType=/Subsample',
    '-dColorImageDownsampleThreshold=1.0',
    '-dGrayImageDownsampleThreshold=1.0',
  ];
}

// Strategies are tried in order and the first one that actually beats the
// original size wins. "high" deliberately keeps Ghostscript's pass-through so
// quality is preserved, and falls back to returning the untouched original
// rather than a larger file.
const STRATEGIES: Record<Level, Strategy[]> = {
  low: [
    { preset: 'screen', extra: [...REENCODE_IMAGES, ...downsample(96)] },
    { preset: 'screen', extra: [...REENCODE_IMAGES, ...downsample(72)] },
  ],
  recommended: [
    { preset: 'ebook', extra: [...REENCODE_IMAGES, ...downsample(150)] },
    { preset: 'screen', extra: [...REENCODE_IMAGES, ...downsample(96)] },
  ],
  high: [{ preset: 'printer', extra: [] }],
};

function formatSize(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const compressPdf: ToolHandler = {
  descriptor: {
    id: 'compress-pdf',
    title: 'Compress PDF',
    summary: 'Compress PDF online free — reduce file size for email and the web without a watermark.',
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
    const before = file.bytes.length;

    let best: Uint8Array | null = null;
    let bestLength = Number.POSITIVE_INFINITY;
    let lastError = '';

    for (const [index, strategy] of STRATEGIES[options.level].entries()) {
      const outPath = ctx.workspace.path(`output-${index}.pdf`);
      const result = await run(
        gs,
        [
          '-sDEVICE=pdfwrite',
          '-dCompatibilityLevel=1.4',
          `-dPDFSETTINGS=/${strategy.preset}`,
          '-dNOPAUSE',
          '-dQUIET',
          '-dBATCH',
          '-dSAFER',
          '-dDetectDuplicateImages=true',
          ...strategy.extra,
          `-sOutputFile=${outPath}`,
          inPath,
        ],
        { cwd: ctx.workspace.dir, timeoutMs: 180000 },
      );

      if (result.code !== 0) {
        lastError = truncate(result.stderr);
        continue;
      }

      const bytes = await readFile(outPath);
      // Only accept a result that is genuinely smaller than the upload.
      if (bytes.length < before && bytes.length < bestLength) {
        best = bytes;
        bestLength = bytes.length;
        break;
      }
    }

    if (!best) {
      if (lastError) {
        throw new AppError('PROCESSING_FAILED', `Compression failed. ${lastError}`);
      }
      // Nothing beat the original: return it unchanged instead of a bigger file.
      return {
        files: [{ filename: `${baseName(options.filename ?? file.filename)}-compressed.pdf`, contentType: 'application/pdf', bytes: file.bytes }],
        warnings: [
          `This PDF is already well optimised (${formatSize(before)}). No smaller version could be produced, so the original file is returned unchanged.`,
        ],
      };
    }

    const ratio = Math.round((1 - best.length / before) * 100);
    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-compressed.pdf`, contentType: 'application/pdf', bytes: best }],
      warnings: [`Reduced size by ${ratio}% (${formatSize(before)} → ${formatSize(best.length)}).`],
    };
  },
};

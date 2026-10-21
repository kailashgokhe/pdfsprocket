import { z } from 'zod';
import sharp from 'sharp';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName } from './pdf.js';

const jpegSchema = z.object({
  quality: z.number().int().min(10).max(95).default(85),
  filename: z.string().max(60).optional(),
});

const pngSchema = z.object({
  filename: z.string().max(60).optional(),
});

const resizeSchema = z.object({
  width: z.number().int().min(1).max(10000).optional(),
  height: z.number().int().min(1).max(10000).optional(),
  fit: z.enum(['cover', 'contain', 'fill', 'inside', 'outside']).default('inside'),
  withoutEnlargement: z.boolean().default(true),
  filename: z.string().max(60).optional(),
});

const passportSchema = z.object({
  size: z.enum(['1x1', '35x45mm', '4x6in', 'custom']).default('1x1'),
  width: z.number().int().min(10).max(2000).default(400),
  height: z.number().int().min(10).max(2000).default(400),
  margin: z.number().int().min(0).max(50).default(0),
  filename: z.string().max(60).optional(),
});

const signSchema = z.object({
  width: z.number().int().min(10).max(1000).default(300),
  height: z.number().int().min(10).max(1000).default(100),
  format: z.enum(['png', 'jpg']).default('png'),
  filename: z.string().max(60).optional(),
});

function detectMime(b: Uint8Array) {
  if (b[0]===0xff && b[1]===0xd8) return 'image/jpeg';
  if (b[0]===0x89 && b[1]===0x50 && b[2]===0x4e && b[3]===0x47) return 'image/png';
  throw new AppError('VALIDATION_FAILED', 'Only JPG/PNG images supported.');
}

function chooseExt(base: string, ext: string) {
  const b = baseName(base || 'image');
  return b.endsWith(ext) ? b : b + ext;
}

export function makeJpgToPngTool(): ToolHandler {
  return {
    descriptor: {
      id: 'jpg-to-png',
      title: 'JPG to PNG',
      summary: 'Convert JPG images to PNG format.',
      category: 'convert-from-pdf',
      minFiles: 1,
      maxFiles: 10,
      maxBytesPerFile: 20*1024*1024,
      optionsSchema: pngSchema,
    },
    async run(ctx): Promise<ToolResult> {
      const opts = pngSchema.parse(ctx.options as any);
      const out: any[] = [];
      for (const f of ctx.files) {
        detectMime(f.bytes);
        const buf = await sharp(f.bytes).png().toBuffer();
        out.push({ filename: chooseExt(opts.filename || f.filename, '.png'), contentType: 'image/png', bytes: buf });
      }
      return { files: out };
    }
  };
}

export function makeImageResizer(): ToolHandler {
  return {
    descriptor: {
      id: 'image-resizer',
      title: 'Image Resizer',
      summary: 'Resize JPG/PNG images to specific dimensions.',
      category: 'edit',
      minFiles: 1,
      maxFiles: 10,
      maxBytesPerFile: 20*1024*1024,
      optionsSchema: resizeSchema,
    },
    async run(ctx): Promise<ToolResult> {
      const opts = resizeSchema.parse(ctx.options as any);
      const out: any[] = [];
      for (const f of ctx.files) {
        detectMime(f.bytes);
        const meta = await sharp(f.bytes).metadata();
        const isPng = meta.format==='png';
        const s = sharp(f.bytes).resize({ width: opts.width, height: opts.height, fit: opts.fit, withoutEnlargement: opts.withoutEnlargement });
        const buf = isPng ? await s.png().toBuffer() : await s.jpeg({ quality: 90 }).toBuffer();
        out.push({ filename: chooseExt(opts.filename || f.filename, isPng?'.png':'.jpg'), contentType: isPng?'image/png':'image/jpeg', bytes: buf });
      }
      return { files: out };
    }
  };
}

export function makeImageCompressor(): ToolHandler {
  return {
    descriptor: {
      id: 'image-compressor',
      title: 'Image Compressor',
      summary: 'Compress JPG/PNG images while preserving quality.',
      category: 'optimize',
      minFiles: 1,
      maxFiles: 10,
      maxBytesPerFile: 20*1024*1024,
      optionsSchema: jpegSchema,
    },
    async run(ctx): Promise<ToolResult> {
      const opts = jpegSchema.parse(ctx.options as any);
      const out: any[] = [];
      for (const f of ctx.files) {
        const mime = detectMime(f.bytes);
        if (mime==='image/jpeg') {
          const buf = await sharp(f.bytes).jpeg({ quality: opts.quality }).toBuffer();
          out.push({ filename: chooseExt(opts.filename || f.filename, '.jpg'), contentType: 'image/jpeg', bytes: buf });
        } else {
          const lvl = Math.max(0,Math.min(9,Math.round((100-opts.quality)/10)));
          const buf = await sharp(f.bytes).png({ compressionLevel: lvl }).toBuffer();
          out.push({ filename: chooseExt(opts.filename || f.filename, '.png'), contentType: 'image/png', bytes: buf });
        }
      }
      return { files: out };
    }
  };
}

export function makePassportPhotoMaker(): ToolHandler {
  return {
    descriptor: {
      id: 'passport-photo-maker',
      title: 'Passport Photo Maker',
      summary: 'Create passport-sized photos from images.',
      category: 'edit',
      minFiles: 1,
      maxFiles: 5,
      maxBytesPerFile: 15*1024*1024,
      optionsSchema: passportSchema,
    },
    async run(ctx): Promise<ToolResult> {
      const opts = passportSchema.parse(ctx.options as any);
      const out: any[] = [];
      for (const f of ctx.files) {
        detectMime(f.bytes);
        let w=400,h=400;
        if (opts.size==='35x45mm') { w=413; h=531; }
        if (opts.size==='4x6in') { w=1200; h=1800; }
        if (opts.size==='custom') { w=opts.width; h=opts.height; }
        const buf = await sharp(f.bytes).resize({ width:w, height:h, fit:'cover', withoutEnlargement:false }).jpeg({ quality: 92 }).toBuffer();
        out.push({ filename: chooseExt(opts.filename || f.filename, '.jpg'), contentType: 'image/jpeg', bytes: buf });
      }
      return { files: out };
    }
  };
}

export function makeSignatureResizer(): ToolHandler {
  return {
    descriptor: {
      id: 'signature-resizer',
      title: 'Signature Resizer',
      summary: 'Resize signature images for documents.',
      category: 'edit',
      minFiles: 1,
      maxFiles: 5,
      maxBytesPerFile: 10*1024*1024,
      optionsSchema: signSchema,
    },
    async run(ctx): Promise<ToolResult> {
      const opts = signSchema.parse(ctx.options as any);
      const out: any[] = [];
      for (const f of ctx.files) {
        detectMime(f.bytes);
        const s = sharp(f.bytes).resize({ width: opts.width, height: opts.height, fit: 'inside', withoutEnlargement: true });
        if (opts.format==='png') {
          const buf = await s.png().toBuffer();
          out.push({ filename: chooseExt(opts.filename || f.filename, '.png'), contentType: 'image/png', bytes: buf });
        } else {
          const buf = await s.jpeg({ quality: 90 }).toBuffer();
          out.push({ filename: chooseExt(opts.filename || f.filename, '.jpg'), contentType: 'image/jpeg', bytes: buf });
        }
      }
      return { files: out };
    }
  };
}

export function makePngToJpgTool(): ToolHandler {
  return {
    descriptor: {
      id: 'png-to-jpg',
      title: 'PNG to JPG',
      summary: 'Convert PNG images to JPG format.',
      category: 'convert-from-pdf',
      minFiles: 1,
      maxFiles: 10,
      maxBytesPerFile: 20*1024*1024,
      optionsSchema: jpegSchema,
    },
    async run(ctx): Promise<ToolResult> {
      const opts = jpegSchema.parse(ctx.options as any);
      const out: any[] = [];
      for (const f of ctx.files) {
        detectMime(f.bytes);
        const buf = await sharp(f.bytes).jpeg({ quality: opts.quality }).toBuffer();
        out.push({ filename: chooseExt(opts.filename || f.filename, '.jpg'), contentType: 'image/jpeg', bytes: buf });
      }
      return { files: out };
    }
  };
}

export const imageCompressor = makeImageCompressor();
export const imageResizer = makeImageResizer();
export const jpgToPng = makeJpgToPngTool();
export const pngToJpg = makePngToJpgTool();
export const passportPhotoMaker = makePassportPhotoMaker();
export const signatureResizer = makeSignatureResizer();

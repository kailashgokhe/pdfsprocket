import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName, loadPdf } from './pdf.js';

const HEX = /^#[0-9a-fA-F]{6}$/;

const textSchema = z.object({
  type: z.literal('text'),
  page: z.number().int().min(0).max(100000),
  // Fractions of the *displayed* page, origin at the top-left. This keeps the
  // editor independent of page rotation and page size.
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  text: z.string().min(1).max(2000),
  font: z.enum(['Helvetica', 'Times', 'Courier']).default('Helvetica'),
  bold: z.boolean().default(false),
  fontSize: z.number().min(4).max(144).default(14),
  color: z.string().regex(HEX).default('#111827'),
});

const boxFields = {
  page: z.number().int().min(0).max(100000),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  width: z.number().min(0).max(1),
  height: z.number().min(0).max(1),
  color: z.string().regex(HEX).optional(),
};

const highlightSchema = z.object({ type: z.literal('highlight'), ...boxFields });
const whiteoutSchema = z.object({ type: z.literal('whiteout'), ...boxFields });

const editSchema = z.discriminatedUnion('type', [textSchema, highlightSchema, whiteoutSchema]);

const optionsSchema = z.object({
  edits: z.array(editSchema).min(1).max(500),
  filename: z.string().max(60).optional(),
});

type Edit = z.infer<typeof editSchema>;

const FONTS: Record<string, { regular: StandardFonts; bold: StandardFonts }> = {
  Helvetica: { regular: StandardFonts.Helvetica, bold: StandardFonts.HelveticaBold },
  Times: { regular: StandardFonts.TimesRoman, bold: StandardFonts.TimesRomanBold },
  Courier: { regular: StandardFonts.Courier, bold: StandardFonts.CourierBold },
};

function normalizeAngle(angle: number): 0 | 90 | 180 | 270 {
  const value = ((Math.round(angle / 90) * 90) % 360 + 360) % 360;
  return value as 0 | 90 | 180 | 270;
}

/** Dimensions of the page as the reader sees it, after its /Rotate value. */
function displaySize(page: PDFPage): { width: number; height: number } {
  const { width, height } = page.getSize();
  const angle = normalizeAngle(page.getRotation().angle);
  return angle === 90 || angle === 270 ? { width: height, height: width } : { width, height };
}

/**
 * Maps a point expressed as a fraction of the displayed page (top-left origin)
 * into pdf-lib user space (bottom-left origin, before rotation). Rotated pages
 * otherwise place every edit in the wrong corner.
 */
export function displayToUser(page: PDFPage, u: number, v: number): { x: number; y: number } {
  const { width: w, height: h } = page.getSize();
  switch (normalizeAngle(page.getRotation().angle)) {
    case 90:
      return { x: v * w, y: u * h };
    case 180:
      return { x: (1 - u) * w, y: v * h };
    case 270:
      return { x: (1 - v) * w, y: (1 - u) * h };
    default:
      return { x: u * w, y: (1 - v) * h };
  }
}

function parseColor(hex: string) {
  return rgb(
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  );
}

/**
 * The standard PDF fonts only cover WinAnsi, so emoji and non-Latin scripts
 * cannot be drawn. Drop those characters instead of failing the whole job.
 */
function encodeSafe(font: PDFFont, text: string, size: number): { text: string; dropped: number } {
  let safe = '';
  let dropped = 0;
  for (const char of text) {
    try {
      font.widthOfTextAtSize(char, size);
      safe += char;
    } catch {
      dropped += 1;
    }
  }
  return { text: safe, dropped };
}

function fits(font: PDFFont, text: string, size: number, maxWidth: number): boolean {
  return font.widthOfTextAtSize(text, size) <= maxWidth;
}

/** Greedy word wrap; over-long words are split character by character. */
function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  const tokens = text.split(/\s+/).filter(Boolean);

  const pushToken = (token: string) => {
    const candidate = line ? `${line} ${token}` : token;
    if (fits(font, candidate, size, maxWidth) || !line) {
      if (!line && !fits(font, token, size, maxWidth) && token.length > 1) {
        let chunk = '';
        for (const char of token) {
          if (chunk && !fits(font, chunk + char, size, maxWidth)) {
            lines.push(chunk);
            chunk = char;
          } else {
            chunk += char;
          }
        }
        line = chunk;
      } else {
        line = candidate;
      }
      return;
    }
    lines.push(line);
    line = token;
  };

  for (const token of tokens) pushToken(token);
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

export const editPdf: ToolHandler = {
  descriptor: {
    id: 'edit-pdf',
    title: 'Edit PDF',
    summary: 'Add text, highlights and whiteouts anywhere on your PDF pages.',
    category: 'edit',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 100 * 1024 * 1024,
    optionsSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = optionsSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');

    const doc = await loadPdf(file);
    const pages = doc.getPages();
    if (pages.length === 0) throw new AppError('VALIDATION_FAILED', 'The PDF has no pages.');

    for (const edit of options.edits) {
      if (edit.page >= pages.length) {
        throw new AppError('VALIDATION_FAILED', `Edit refers to page ${edit.page + 1}, but the PDF only has ${pages.length} page(s).`);
      }
    }

    const fontCache = new Map<string, PDFFont>();
    const getFont = async (edit: Extract<Edit, { type: 'text' }>): Promise<PDFFont> => {
      const family = FONTS[edit.font] ?? FONTS.Helvetica!;
      const name = edit.bold ? family.bold : family.regular;
      const key = `${edit.font}-${edit.bold ? 'bold' : 'regular'}`;
      let font = fontCache.get(key);
      if (!font) {
        font = await doc.embedFont(name);
        fontCache.set(key, font);
      }
      return font;
    };

    let droppedCharacters = 0;
    const touched = new Set<number>();

    for (const edit of options.edits) {
      const page = pages[edit.page]!;
      const display = displaySize(page);

      if (edit.type === 'highlight' || edit.type === 'whiteout') {
        const width = Math.min(edit.width, 1 - edit.x);
        const height = Math.min(edit.height, 1 - edit.y);
        if (width <= 0 || height <= 0) continue;

        const corner = displayToUser(page, edit.x, edit.y);
        const opposite = displayToUser(page, edit.x + width, edit.y + height);
        const x = Math.min(corner.x, opposite.x);
        const y = Math.min(corner.y, opposite.y);
        const boxWidth = Math.abs(opposite.x - corner.x);
        const boxHeight = Math.abs(opposite.y - corner.y);
        if (boxWidth <= 0.5 || boxHeight <= 0.5) continue;

        const isWhiteout = edit.type === 'whiteout';
        page.drawRectangle({
          x,
          y,
          width: boxWidth,
          height: boxHeight,
          color: parseColor(edit.color ?? (isWhiteout ? '#ffffff' : '#fde68a')),
          opacity: isWhiteout ? 1 : 0.45,
          borderWidth: 0,
        });
        touched.add(edit.page);
        continue;
      }

      const font = await getFont(edit);
      const safe = encodeSafe(font, edit.text, edit.fontSize);
      droppedCharacters += safe.dropped;
      if (!safe.text.trim()) continue;

      const u = Math.min(Math.max(edit.x, 0), 1);
      const v = Math.min(Math.max(edit.y, 0), 1);
      const maxWidth = Math.max(font.widthOfTextAtSize('M', edit.fontSize), (1 - u) * display.width - 2);
      const lines = wrap(safe.text, font, edit.fontSize, maxWidth);
      const lineHeight = edit.fontSize * 1.25;
      const rotation = normalizeAngle(page.getRotation().angle);
      const topOfText = v * display.height + edit.fontSize * 0.8;

      lines.forEach((line, index) => {
        const lineTop = topOfText + index * lineHeight;
        if (lineTop > display.height + edit.fontSize) return;
        const point = displayToUser(page, u, lineTop / display.height);
        page.drawText(line, {
          x: point.x,
          y: point.y,
          size: edit.fontSize,
          font,
          color: parseColor(edit.color),
          // Cancel the page rotation so the text reads horizontally on screen.
          rotate: degrees(rotation),
        });
      });
      touched.add(edit.page);
    }

    const bytes = await doc.save({ useObjectStreams: true });
    const warnings = [`Applied ${options.edits.length} edit(s) across ${touched.size} page(s).`];
    if (droppedCharacters > 0) {
      warnings.push('Some characters (such as emoji or non-Latin scripts) cannot be drawn with the built-in fonts and were skipped.');
    }

    return {
      files: [{ filename: `${baseName(options.filename ?? file.filename)}-edited.pdf`, contentType: 'application/pdf', bytes }],
      warnings,
    };
  },
};

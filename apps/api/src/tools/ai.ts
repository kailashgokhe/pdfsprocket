import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { z } from 'zod';
import { AppError, type ToolHandler, type ToolResult } from '@pdfsprocket/core';
import { baseName } from './pdf.js';
import { extractText } from './bin/extractText.js';

const BASE_URL = process.env.PDFSPROCKET_AI_BASE_URL ?? 'https://api.openai.com/v1';
const API_KEY = process.env.PDFSPROCKET_AI_KEY ?? '';
const MODEL = process.env.PDFSPROCKET_AI_MODEL ?? 'gpt-4o-mini';
const MAX_INPUT_CHARS = 14000;

export function aiConfigured(): boolean {
  return API_KEY.length > 0;
}

async function callModel(system: string, user: string): Promise<string> {
  if (!aiConfigured()) {
    throw new AppError('TOOL_UNAVAILABLE', 'AI features are not configured on this server right now.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      // Diagnostic detail is logged server-side only. The API key is sent in a
      // request header and is never part of this body, so it is safe to log a
      // truncated snippet here; the user only sees a friendly message.
      console.error(`[ai] provider request failed: status=${response.status} body=${detail.slice(0, 500)}`);
      throw new AppError('PROCESSING_FAILED', 'The AI service could not complete the request. Please try again later.');
    }
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) throw new AppError('PROCESSING_FAILED', 'The AI service returned an empty response.');
    return content;
  } catch (cause) {
    if (cause instanceof AppError) throw cause;
    throw new AppError('PROCESSING_FAILED', 'The AI service could not be reached.', { cause });
  } finally {
    clearTimeout(timer);
  }
}

async function makeResultPdf(title: string, body: string, sourceName: string, suffix: string): Promise<ToolResult> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const margin = 56;
  const pageSize: [number, number] = [595.28, 841.89];
  const lineHeight = 16;
  const fontSize = 11;
  const maxWidth = pageSize[0] - margin * 2;

  let page = doc.addPage(pageSize);
  let y = pageSize[1] - margin;
  page.drawText(title, { x: margin, y, size: 18, font: bold, color: rgb(0.1, 0.1, 0.1) });
  y -= 32;

  const wrap = (text: string): string[] => {
    const lines: string[] = [];
    for (const paragraph of text.split(/\n+/)) {
      let current = '';
      for (const word of paragraph.split(/\s+/)) {
        const candidate = current ? `${current} ${word}` : word;
        if (font.widthOfTextAtSize(candidate, fontSize) > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = candidate;
        }
      }
      lines.push(current);
      lines.push('');
    }
    return lines;
  };

  for (const line of wrap(body)) {
    if (y < margin) {
      page = doc.addPage(pageSize);
      y = pageSize[1] - margin;
    }
    if (line) page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0.15, 0.15, 0.15) });
    y -= lineHeight;
  }

  const bytes = await doc.save({ useObjectStreams: true });
  return {
    files: [{ filename: `${baseName(sourceName)}-${suffix}.pdf`, contentType: 'application/pdf', bytes }],
  };
}

const summarizeSchema = z.object({
  language: z.enum(['English', 'Hindi', 'Spanish', 'Portuguese', 'French']).default('English'),
  detail: z.enum(['brief', 'standard', 'detailed']).default('standard'),
  filename: z.string().max(60).optional(),
});

export const aiSummarizer: ToolHandler = {
  descriptor: {
    id: 'ai-summarizer',
    title: 'AI PDF Summarizer',
    summary: 'Generate a concise summary of a document with AI, exported as a PDF.',
    category: 'ai',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 50 * 1024 * 1024,
    optionsSchema: summarizeSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = summarizeSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');

    const text = (await extractText(ctx, file)).trim();
    if (text.length < 40) {
      throw new AppError('VALIDATION_FAILED', 'There is not enough text to summarise. Try OCR first for scanned documents.');
    }

    const instruction =
      options.detail === 'brief'
        ? 'Reply with a single tight paragraph (max 80 words).'
        : options.detail === 'detailed'
          ? 'Reply with a structured summary: an overview, then 5-8 bullet key points, then any action items.'
          : 'Reply with a short overview paragraph followed by 3-5 bullet key points.';

    const summary = await callModel(
      `You are a precise document analyst. Summarise in ${options.language}. ${instruction} Do not invent facts.`,
      text.slice(0, MAX_INPUT_CHARS),
    );

    return makeResultPdf('Document Summary', summary, options.filename ?? file.filename, 'summary');
  },
};

const translateSchema = z.object({
  targetLanguage: z.enum(['English', 'Hindi', 'Spanish', 'Portuguese', 'French', 'German', 'Arabic']).default('English'),
  filename: z.string().max(60).optional(),
});

export const translatePdf: ToolHandler = {
  descriptor: {
    id: 'translate-pdf',
    title: 'Translate PDF',
    summary: 'Translate a PDF’s text into another language and export a clean translated PDF.',
    category: 'ai',
    minFiles: 1,
    maxFiles: 1,
    maxBytesPerFile: 50 * 1024 * 1024,
    optionsSchema: translateSchema,
  },

  async run(ctx): Promise<ToolResult> {
    const options = translateSchema.parse(ctx.options);
    const file = ctx.files[0];
    if (!file) throw new AppError('BAD_REQUEST', 'No file supplied.');

    const text = (await extractText(ctx, file)).trim();
    if (text.length < 20) {
      throw new AppError('VALIDATION_FAILED', 'There is not enough text to translate. Try OCR first for scanned documents.');
    }

    const translated = await callModel(
      `You are a professional translator. Translate the user's text into ${options.targetLanguage}. Preserve paragraphs and meaning. Output only the translation.`,
      text.slice(0, MAX_INPUT_CHARS),
    );

    return makeResultPdf(`Translation (${options.targetLanguage})`, translated, options.filename ?? file.filename, 'translated');
  },
};

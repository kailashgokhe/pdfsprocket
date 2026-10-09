import { PDFDocument } from 'pdf-lib';
import { AppError } from '@pdfsprocket/core';
import type { UploadedFile } from '@pdfsprocket/core';

export const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

export function assertPdf(file: UploadedFile): void {
  const head = file.bytes.subarray(0, 5);
  const ok = PDF_MAGIC.every((byte, index) => head[index] === byte);
  if (!ok) {
    throw new AppError('VALIDATION_FAILED', `"${file.filename}" is not a valid PDF.`);
  }
}

export async function loadPdf(file: UploadedFile): Promise<PDFDocument> {
  assertPdf(file);
  try {
    return await PDFDocument.load(file.bytes, { ignoreEncryption: false, updateMetadata: false });
  } catch (cause) {
    throw new AppError('PROCESSING_FAILED', `"${file.filename}" could not be opened. It may be damaged or password-protected.`, { cause });
  }
}

export async function loadAll(files: readonly UploadedFile[]): Promise<PDFDocument[]> {
  const docs: PDFDocument[] = [];
  for (const file of files) {
    docs.push(await loadPdf(file));
  }
  return docs;
}

export function baseName(filename: string): string {
  const trimmed = filename.replace(/[/\\]/g, '_');
  const dot = trimmed.lastIndexOf('.');
  const name = dot > 0 ? trimmed.slice(0, dot) : trimmed;
  return name.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 60) || 'document';
}

export function sanitizedOptionString(value: unknown, fallback: string, maxLength = 40): string {
  if (typeof value !== 'string' || value.trim().length === 0) return fallback;
  return value.trim().slice(0, maxLength);
}

import { z } from 'zod';
import { AppError, statusFor, isAppError, type UploadedFile } from '@pdfsprocket/core';

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MAX_TOTAL_BYTES = 400 * 1024 * 1024;
const MAX_FILES = 20;

export const optionsSchema = z.object({
  tool: z.string().min(1).max(64),
  jobId: z.string().max(64).optional(),
  options: z.string().max(4000).optional(),
}).passthrough();

export function parseOptions(raw: string | undefined): Record<string, unknown> {
  if (!raw || raw.trim().length === 0) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('not an object');
    }
    return value as Record<string, unknown>;
  } catch (cause) {
    throw new AppError('BAD_REQUEST', 'The "options" field must be a JSON object.', { cause });
  }
}

export function toAppError(cause: unknown): AppError {
  if (isAppError(cause)) return cause;
  return new AppError('PROCESSING_FAILED', cause instanceof Error ? cause.message : 'Unexpected failure.', { cause });
}

export { statusFor };
export const LIMITS = { MAX_FILE_BYTES, MAX_TOTAL_BYTES, MAX_FILES } as const;
export type { UploadedFile };

export type ErrorCode =
  | 'BAD_REQUEST'
  | 'TOOL_NOT_FOUND'
  | 'VALIDATION_FAILED'
  | 'TOO_MANY_FILES'
  | 'FILE_TOO_LARGE'
  | 'PROCESSING_FAILED'
  | 'TOOL_UNAVAILABLE'
  | 'NOT_FOUND';

const STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  TOOL_NOT_FOUND: 404,
  VALIDATION_FAILED: 422,
  TOO_MANY_FILES: 413,
  FILE_TOO_LARGE: 413,
  PROCESSING_FAILED: 500,
  TOOL_UNAVAILABLE: 503,
  NOT_FOUND: 404,
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  constructor(code: ErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
    this.status = STATUS[code];
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

export function statusFor(value: unknown): number {
  return isAppError(value) ? value.status : 500;
}

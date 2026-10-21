import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { isAppError } from '@pdfsprocket/core';

export interface HttpErrorBody {
  readonly status: number;
  readonly code: string;
  readonly message: string;
}

// Single user-safe message for every unexpected/internal failure. The real
// error (message + stack) is logged server-side only and never sent to clients.
export const GENERIC_INTERNAL_MESSAGE = 'Something went wrong on our side. Please try again.';

const GENERIC_INTERNAL_BODY: HttpErrorBody = {
  status: 500,
  code: 'PROCESSING_FAILED',
  message: GENERIC_INTERNAL_MESSAGE,
};

// Friendly, non-sensitive bodies for client (4xx) errors raised by Fastify or
// its plugins (e.g. multipart limits, body limits, unsupported media types).
const CLIENT_ERRORS: Record<number, { code: string; message: string }> = {
  400: { code: 'BAD_REQUEST', message: 'The request could not be processed.' },
  401: { code: 'BAD_REQUEST', message: 'Authentication is required.' },
  403: { code: 'BAD_REQUEST', message: 'You are not allowed to perform that action.' },
  404: { code: 'NOT_FOUND', message: 'The requested resource was not found.' },
  405: { code: 'BAD_REQUEST', message: 'That method is not allowed here.' },
  408: { code: 'BAD_REQUEST', message: 'The request timed out.' },
  413: { code: 'FILE_TOO_LARGE', message: 'The uploaded file is too large.' },
  415: { code: 'BAD_REQUEST', message: 'Unsupported content type.' },
  422: { code: 'VALIDATION_FAILED', message: 'The request could not be validated.' },
  429: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down and try again.' },
};

const FALLBACK_CLIENT_ERROR = { code: 'BAD_REQUEST', message: 'The request could not be processed.' } as const;

function statusCodeOf(cause: unknown): number | null {
  if (typeof cause === 'object' && cause !== null) {
    const value = (cause as { statusCode?: unknown }).statusCode;
    if (typeof value === 'number' && Number.isInteger(value)) return value;
  }
  return null;
}

/**
 * Map any thrown value to the HTTP body sent to the client.
 * - Intentional `AppError`s keep their exact status/code/message.
 * - Fastify/framework 4xx errors keep their status but get a friendly message.
 * - Everything else (unexpected, 5xx) becomes a generic 500 + PROCESSING_FAILED.
 * Never includes stack traces or raw internal error messages.
 */
export function toHttpError(cause: unknown): HttpErrorBody {
  if (isAppError(cause)) {
    return { status: cause.status, code: cause.code, message: cause.message };
  }

  const statusCode = statusCodeOf(cause);
  if (statusCode !== null && statusCode >= 400 && statusCode < 500) {
    const mapped = CLIENT_ERRORS[statusCode] ?? FALLBACK_CLIENT_ERROR;
    return { status: statusCode, code: mapped.code, message: mapped.message };
  }

  return GENERIC_INTERNAL_BODY;
}

/**
 * Fastify global error handler. Unexpected errors are logged server-side with
 * their stack (never request bodies, file contents, or secrets) and returned to
 * clients only as a generic 500 body. See index.ts for why `trustProxy` stays
 * off.
 */
export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply): void {
  const body = toHttpError(error);

  if (body.status >= 500) {
    if (isAppError(error)) {
      // Known, expected 5xx (e.g. a tool reported PROCESSING_FAILED). The
      // message is authored and user-safe, so log only the code.
      request.log.warn({ code: error.code }, 'Handled server error');
    } else {
      request.log.error({ err: error }, 'Unhandled server error');
    }
  }

  reply.status(body.status).send({ error: { code: body.code, message: body.message } });
}

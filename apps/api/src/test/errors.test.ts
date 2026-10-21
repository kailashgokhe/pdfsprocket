import { test } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { AppError } from '@pdfsprocket/core';
import { GENERIC_INTERNAL_MESSAGE, errorHandler, toHttpError } from '../http/errors.js';

type ErrorCode = AppError['code'];

const EXPECTED_STATUS: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  TOOL_NOT_FOUND: 404,
  VALIDATION_FAILED: 422,
  TOO_MANY_FILES: 413,
  FILE_TOO_LARGE: 413,
  PROCESSING_FAILED: 500,
  TOOL_UNAVAILABLE: 503,
  NOT_FOUND: 404,
};

for (const code of Object.keys(EXPECTED_STATUS) as ErrorCode[]) {
  test(`toHttpError keeps AppError(${code}) status, code and message`, () => {
    const message = `intentional message for ${code}`;
    const body = toHttpError(new AppError(code, message));
    assert.equal(body.status, EXPECTED_STATUS[code]);
    assert.equal(body.code, code);
    assert.equal(body.message, message);
  });
}

test('toHttpError hides unexpected errors behind a generic 500', () => {
  const internal = 'connect ECONNREFUSED 10.0.0.5:5432 while reading /etc/secrets/token';
  const body = toHttpError(new Error(internal));
  assert.equal(body.status, 500);
  assert.equal(body.code, 'PROCESSING_FAILED');
  assert.equal(body.message, GENERIC_INTERNAL_MESSAGE);
  assert.doesNotMatch(body.message, /ECONNREFUSED|secrets|token/);
});

test('toHttpError handles non-Error thrown values', () => {
  for (const value of [undefined, null, 'oops', 42, { nope: true }]) {
    const body = toHttpError(value);
    assert.equal(body.status, 500);
    assert.equal(body.code, 'PROCESSING_FAILED');
    assert.equal(body.message, GENERIC_INTERNAL_MESSAGE);
  }
});

test('toHttpError maps framework 4xx statusCodes to friendly client errors', () => {
  const cases: [number, string][] = [
    [400, 'BAD_REQUEST'],
    [404, 'NOT_FOUND'],
    [413, 'FILE_TOO_LARGE'],
    [415, 'BAD_REQUEST'],
    [422, 'VALIDATION_FAILED'],
    [429, 'RATE_LIMITED'],
  ];
  for (const [statusCode, code] of cases) {
    const body = toHttpError(Object.assign(new Error('raw internal detail'), { statusCode }));
    assert.equal(body.status, statusCode);
    assert.equal(body.code, code);
    assert.doesNotMatch(body.message, /raw internal detail/);
  }
});

test('toHttpError treats a non-AppError 5xx as an unexpected 500', () => {
  const body = toHttpError(Object.assign(new Error('boom'), { statusCode: 503 }));
  assert.equal(body.status, 500);
  assert.equal(body.code, 'PROCESSING_FAILED');
  assert.equal(body.message, GENERIC_INTERNAL_MESSAGE);
});

test('errorHandler returns a generic 500 and never leaks the raw error', async () => {
  const app = Fastify();
  app.setErrorHandler(errorHandler);
  app.get('/boom', async () => {
    throw new Error('secret internal detail: /var/run/secrets/token');
  });
  await app.ready();
  try {
    const res = await app.inject({ method: 'GET', url: '/boom' });
    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.json(), { error: { code: 'PROCESSING_FAILED', message: GENERIC_INTERNAL_MESSAGE } });
    assert.doesNotMatch(res.payload, /secret internal detail|token|\.ts:\d/);
  } finally {
    await app.close();
  }
});

test('errorHandler preserves intentional AppError status and message', async () => {
  const app = Fastify();
  app.setErrorHandler(errorHandler);
  app.get('/unavailable', async () => {
    throw new AppError('TOOL_UNAVAILABLE', 'Compress PDF is not available on this server right now.');
  });
  await app.ready();
  try {
    const res = await app.inject({ method: 'GET', url: '/unavailable' });
    assert.equal(res.statusCode, 503);
    assert.deepEqual(res.json(), {
      error: { code: 'TOOL_UNAVAILABLE', message: 'Compress PDF is not available on this server right now.' },
    });
  } finally {
    await app.close();
  }
});

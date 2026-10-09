import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AppError, ToolRegistry, statusFor } from '../index.js';
import type { ToolHandler, ToolResult } from '../index.js';

const noopTool: ToolHandler = {
  descriptor: {
    id: 'noop',
    title: 'No-op',
    summary: 'does nothing',
    category: 'organize',
    minFiles: 1,
    maxFiles: 2,
    maxBytesPerFile: 10,
  },
  async run(): Promise<ToolResult> {
    return { files: [] };
  },
};

test('registry registers and resolves tools', () => {
  const registry = new ToolRegistry().register(noopTool);
  assert.equal(registry.has('noop'), true);
  assert.equal(registry.get('noop').descriptor.title, 'No-op');
  assert.equal(registry.list().length, 1);
});

test('registry rejects duplicate ids', () => {
  const registry = new ToolRegistry().register(noopTool);
  assert.throws(() => registry.register(noopTool), /already registered/);
});

test('registry throws TOOL_NOT_FOUND for unknown id', () => {
  const registry = new ToolRegistry();
  try {
    registry.get('nope');
    assert.fail('expected throw');
  } catch (error) {
    assert.ok(error instanceof AppError);
    assert.equal(error.code, 'TOOL_NOT_FOUND');
    assert.equal(error.status, 404);
  }
});

test('AppError carries correct HTTP status', () => {
  assert.equal(new AppError('FILE_TOO_LARGE', 'big').status, 413);
  assert.equal(new AppError('VALIDATION_FAILED', 'bad').status, 422);
  assert.equal(new AppError('BAD_REQUEST', 'bad').status, 400);
  assert.equal(statusFor(new Error('x')), 500);
  assert.equal(statusFor(new AppError('NOT_FOUND', 'x')), 404);
});

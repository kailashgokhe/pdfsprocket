import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from '../http/rateLimit.js';

test('allows up to the limit then blocks with a retry hint', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 3 });

  assert.equal(limiter.check('ip-1').allowed, true);
  assert.equal(limiter.check('ip-1').allowed, true);
  const third = limiter.check('ip-1');
  assert.equal(third.allowed, true);
  assert.equal(third.remaining, 0);

  const fourth = limiter.check('ip-1');
  assert.equal(fourth.allowed, false);
  assert.ok(fourth.retryAfterSeconds > 0);
});

test('tracks clients independently', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 1 });
  assert.equal(limiter.check('a').allowed, true);
  assert.equal(limiter.check('a').allowed, false);
  assert.equal(limiter.check('b').allowed, true);
});

test('frees the slot once the window passes', () => {
  const limiter = createRateLimiter({ windowMs: 20, max: 1 });
  assert.equal(limiter.check('x').allowed, true);
  assert.equal(limiter.check('x').allowed, false);
  return new Promise<void>((resolve) => {
    setTimeout(() => {
      assert.equal(limiter.check('x').allowed, true);
      resolve();
    }, 30);
  });
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generationWithRetry } from '../lib/generation-retry.ts';

test('stopping before generation starts makes no provider request', async () => {
  const controller = new AbortController();
  controller.abort();
  let calls = 0;
  await assert.rejects(generationWithRetry(async () => { calls++; return new Response(); }, undefined, controller.signal), { name: 'AbortError' });
  assert.equal(calls, 0);
});

test('stopping an in-flight request does not retry it', async () => {
  const controller = new AbortController();
  let calls = 0;
  const pending = generationWithRetry(() => {
    calls++;
    return new Promise((_, reject) => controller.signal.addEventListener('abort', () => reject(controller.signal.reason), { once: true }));
  }, undefined, controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(calls, 1);
});

test('stopping during backoff cancels the wait and prevents another request', { timeout: 500 }, async () => {
  const controller = new AbortController();
  let calls = 0;
  const pending = generationWithRetry(async () => { calls++; return new Response('', { status: 503 }); }, undefined, controller.signal);
  const timer = setTimeout(() => controller.abort(), 10);
  try { await assert.rejects(pending, { name: 'AbortError' }); }
  finally { clearTimeout(timer); }
  assert.equal(calls, 1);
});

test('transient errors still retry when generation is not stopped', async () => {
  let calls = 0;
  const result = await generationWithRetry(async () => new Response('', { status: ++calls === 1 ? 503 : 200 }), async () => {});
  assert.equal(result.status, 200);
  assert.equal(calls, 2);
});

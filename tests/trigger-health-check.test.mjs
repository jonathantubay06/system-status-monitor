import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import trigger, { config } from '../netlify/functions/trigger-health-check.mjs';

const realFetch = globalThis.fetch;
let calls;
let status;

beforeEach(() => {
  calls = [];
  status = 204;
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return new Response(null, { status });
  };
  delete process.env.GITHUB_REPO;
  delete process.env.HEALTH_TRIGGER_MODE;
  delete process.env.HEALTH_CHECK_GITHUB_TOKEN;
});
afterEach(() => { globalThis.fetch = realFetch; });

test('runs hourly', () => assert.equal(config.schedule, '@hourly'));

test('is a dry run by default, even with a token', async () => {
  process.env.HEALTH_CHECK_GITHUB_TOKEN = 'test-token';
  await trigger();
  assert.equal(calls.length, 0);
});

test('live mode starts monitor.yml on main once', async () => {
  process.env.HEALTH_TRIGGER_MODE = 'live';
  process.env.HEALTH_CHECK_GITHUB_TOKEN = 'test-token';
  await trigger();
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /system-status-monitor\/actions\/workflows\/monitor\.yml\/dispatches$/);
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer test-token');
  assert.deepEqual(JSON.parse(calls[0].options.body), { ref: 'main' });
});

test('live mode without a token fails before calling GitHub', async () => {
  process.env.HEALTH_TRIGGER_MODE = 'live';
  await assert.rejects(trigger(), /not set/);
  assert.equal(calls.length, 0);
});

test('a GitHub refusal is reported once, without the token', async () => {
  process.env.HEALTH_TRIGGER_MODE = 'live';
  process.env.HEALTH_CHECK_GITHUB_TOKEN = 'test-token';
  status = 403;
  await assert.rejects(trigger(), (e) => /HTTP 403/.test(e.message) && !e.message.includes('test-token'));
  assert.equal(calls.length, 1);
});

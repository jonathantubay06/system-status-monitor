import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { publicResult } = require('../scripts/public-result.js');
const { handler } = require('../netlify/functions/get-projects.js');

const project = {
  airtableId: 'rec1', name: 'Demo', type: 'custom', id: 'demo', alertEmail: '', checkPage: '/x', group: '',
  url: 'https://demo.example/magic-authentication?magic-token=test-link#h',
  loginEmail: 'login@demo.example', loginPassword: 'test-password', alertThreshold: 0, alertChannel: 'email',
};

test('a public result has no login details or sign-in token', () => {
  const out = publicResult(project, { status: 'operational', components: [] });
  assert.doesNotMatch(JSON.stringify(out), /login@demo|test-password|test-link|loginEmail|loginPassword/);
  assert.equal(out.url, 'https://demo.example/magic-authentication');
  assert.equal(out.name, 'Demo');
  assert.equal(out.status, 'operational');
});

test('monitor.js writes results only through publicResult', () => {
  const src = readFileSync(new URL('../scripts/monitor.js', import.meta.url), 'utf8');
  assert.equal(src.match(/results\.push\(/g).length, src.match(/results\.push\(publicResult\(/g).length);
});

test('the published status.json has no login details', () => {
  const text = readFileSync(new URL('../dashboard/status.json', import.meta.url), 'utf8');
  assert.doesNotMatch(text, /loginEmail|loginPassword|magic-token/);
});

const realFetch = globalThis.fetch;
let calls;
beforeEach(() => {
  calls = 0;
  process.env.ADMIN_PASSWORD = 'test-admin';
  globalThis.fetch = async () => {
    calls++;
    return new Response(JSON.stringify({ records: [{ id: 'rec1', fields: { 'Project Name': 'Demo' } }] }));
  };
});
afterEach(() => { globalThis.fetch = realFetch; delete process.env.ADMIN_PASSWORD; });

test('get-projects refuses callers without the admin password', async () => {
  for (const headers of [{}, { authorization: 'Bearer wrong' }]) {
    assert.equal((await handler({ httpMethod: 'GET', headers })).statusCode, 401);
  }
  delete process.env.ADMIN_PASSWORD;
  assert.equal((await handler({ httpMethod: 'GET', headers: {} })).statusCode, 401);
  assert.equal(calls, 0);
});

test('get-projects answers the admin', async () => {
  const res = await handler({ httpMethod: 'GET', headers: { authorization: 'Bearer test-admin' } });
  assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(res.body).projects[0].name, 'Demo');
});

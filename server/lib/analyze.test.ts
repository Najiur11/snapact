import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { handleAnalyze } from './analyze.js';
import { resetRateLimit } from './rateLimit.js';

const body = (over: Record<string, unknown> = {}) => ({
  image: 'A'.repeat(200),
  mimeType: 'image/jpeg',
  today: '2026-12-20',
  timezone: 'Asia/Dhaka',
  deviceId: 'device-123456',
  ...over,
});
const post = (b: unknown, headers: Record<string, string> = {}) =>
  new Request('http://x/api/analyze', { method: 'POST', body: JSON.stringify(b), headers: { 'content-type': 'application/json', ...headers } });

const valid = {
  type: 'event', confidence: 0.9, language: 'en', title: 'Tech Summit', summary: 'A conference.', rawText: 'TECH SUMMIT',
  lowConfidenceFields: [], event: { title: 'Tech Summit', startDate: '2026-12-28', startTime: '09:00', endDate: null, endTime: null, location: 'Dhaka', description: null },
  contact: null, place: null, receipt: null, link: null, text: null,
};

beforeEach(() => resetRateLimit());

test('returns the validated result', async () => {
  const res = await handleAnalyze(post(body()), async () => JSON.stringify(valid), {});
  assert.equal(res.status, 200);
  const j = await res.json();
  assert.equal(j.result.type, 'event');
  assert.equal(j.result.event.location, 'Dhaka');
});

test('rejects a bad request', async () => {
  const res = await handleAnalyze(post(body({ today: 'yesterday' })), async () => '{}', {});
  assert.equal(res.status, 400);
});

test('falls back to "other" when the model breaks the schema', async () => {
  const res = await handleAnalyze(post(body()), async () => '{"type":"banana"}', {});
  const j = await res.json();
  assert.equal(res.status, 200);
  assert.equal(j.result.type, 'other');
  assert.equal(j.warning, 'schema_mismatch');
});

test('maps a Gemini 429 to ai_busy', async () => {
  const res = await handleAnalyze(post(body()), async () => { throw Object.assign(new Error('quota'), { status: 429 }); }, {});
  assert.equal(res.status, 429);
  assert.equal((await res.json()).error, 'ai_busy');
});

test('requires the app token when one is configured', async () => {
  const res = await handleAnalyze(post(body()), async () => JSON.stringify(valid), { appToken: 'secret' });
  assert.equal(res.status, 401);
  const ok = await handleAnalyze(post(body(), { 'x-snapact-token': 'secret' }), async () => JSON.stringify(valid), { appToken: 'secret' });
  assert.equal(ok.status, 200);
});

test('rate limits one device after 8 calls in a minute', async () => {
  let last = 0;
  for (let i = 0; i < 9; i++) last = (await handleAnalyze(post(body()), async () => JSON.stringify(valid), {})).status;
  assert.equal(last, 429);
});

test('explains a wrong model name', async () => {
  const res = await handleAnalyze(post(body()), async () => { throw Object.assign(new Error('models/x is not found'), { status: 404 }); }, {});
  const j = await res.json();
  assert.equal(j.error, 'model_not_found');
  assert.match(j.detail, /not found/);
});

test('adds the image fingerprint when a hasher is given', async () => {
  const res = await handleAnalyze(post(body()), async () => JSON.stringify(valid), { hash: async () => 'abcdef0123456789' });
  assert.equal((await res.json()).imageHash, 'abcdef0123456789');
});

test('prompt asks for Western digits in phone numbers', async () => {
  const { systemPrompt } = await import('./prompt.js');
  assert.match(systemPrompt('2026-12-20', 'Asia/Dhaka'), /Western digits 0-9/);
});

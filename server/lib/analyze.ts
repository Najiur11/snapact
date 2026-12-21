import { AnalyzeRequest, AnalyzeResult } from './schema.js';
import { checkRateLimit } from './rateLimit.js';

/** Calls the model and returns its raw JSON text. Injected so it can be faked in tests. */
export type Generate = (req: AnalyzeRequest) => Promise<string | undefined>;

export type HandlerEnv = { appToken?: string; hash?: (imageBase64: string) => Promise<string> };

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

const FALLBACK: AnalyzeResult = {
  type: 'other',
  confidence: 0,
  language: 'en',
  title: 'Unreadable photo',
  summary: 'Nothing useful could be read from this photo.',
  rawText: '',
  lowConfidenceFields: [],
  event: null,
  contact: null,
  place: null,
  receipt: null,
  link: null,
  text: null,
};

export async function handleAnalyze(request: Request, generate: Generate, env: HandlerEnv): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (env.appToken && request.headers.get('x-snapact-token') !== env.appToken) {
    return json({ error: 'unauthorized' }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_json' }, 400);
  }
  const parsed = AnalyzeRequest.safeParse(body);
  if (!parsed.success) return json({ error: 'bad_request', detail: parsed.error.issues[0]?.message }, 400);

  const limit = checkRateLimit(parsed.data.deviceId);
  if (!limit.ok) return json({ error: 'rate_limited', retryAfterSec: limit.retryAfterSec }, 429, { 'retry-after': String(limit.retryAfterSec) });

  let text: string | undefined;
  try {
    text = await generate(parsed.data);
  } catch (e) {
    const status = typeof e === 'object' && e && 'status' in e ? Number((e as { status: unknown }).status) : 0;
    // Gemini's error text names the problem (wrong model, bad key…) and never contains the key itself.
    const detail = (e instanceof Error ? e.message : String(e)).slice(0, 300);
    console.error('Gemini call failed', status, detail);
    if (status === 429) return json({ error: 'ai_busy', retryAfterSec: 60, detail }, 429, { 'retry-after': '60' });
    if (status === 404) return json({ error: 'model_not_found', detail }, 502);
    if (status === 401 || status === 403) return json({ error: 'bad_api_key', detail }, 502);
    if (status === 400) return json({ error: 'ai_rejected', detail }, 422);
    return json({ error: 'ai_unavailable', status, detail }, 502);
  }

  // Fingerprint of the photo, so the app can spot repeated scans. Optional: never fails the request.
  const imageHash = env.hash ? await env.hash(parsed.data.image).catch(() => null) : null;

  try {
    const result = AnalyzeResult.parse(JSON.parse(text ?? ''));
    return json({ result, imageHash });
  } catch {
    // The model broke the schema: answer with a safe "other" result instead of failing.
    return json({ result: FALLBACK, imageHash, warning: 'schema_mismatch' });
  }
}

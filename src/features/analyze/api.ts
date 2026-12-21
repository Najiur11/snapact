import { getDeviceId } from '@/lib/deviceId';
import type { AnalyzeResult } from './types';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
const APP_TOKEN = process.env.EXPO_PUBLIC_APP_TOKEN;

export type AnalyzeErrorKind = 'not_configured' | 'network' | 'busy' | 'timeout' | 'failed';

export class AnalyzeError extends Error {
  constructor(
    public kind: AnalyzeErrorKind,
    public retryAfterSec?: number,
    /** Technical reason for the screen's small print, e.g. "HTTP 502 ai_unavailable". */
    public detail?: string,
  ) {
    super(detail ? `${kind}: ${detail}` : kind);
  }
}

export function isApiConfigured(): boolean {
  return Boolean(API_URL);
}

function localDate(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Sends one JPEG (base64) to our server, which asks Gemini. Throws AnalyzeError on failure. */
export async function analyzeImage(base64: string, signal?: AbortSignal): Promise<{ result: AnalyzeResult; imageHash: string | null }> {
  if (!API_URL) throw new AnalyzeError('not_configured');
  // Manual timeout: AbortSignal.timeout/any are not available on every React Native engine.
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 35_000);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/analyze`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(APP_TOKEN ? { 'x-snapact-token': APP_TOKEN } : {}) },
      body: JSON.stringify({
        image: base64,
        mimeType: 'image/jpeg',
        today: localDate(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        deviceId: getDeviceId(),
      }),
      signal: controller.signal,
    });
  } catch (e) {
    if (timedOut) throw new AnalyzeError('timeout');
    if (signal?.aborted) throw e;
    throw new AnalyzeError('network', undefined, e instanceof Error ? e.message : undefined);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }

  if (res.status === 429) {
    const body = await res.json().catch(() => ({}));
    throw new AnalyzeError('busy', Number(body.retryAfterSec) || 60, 'HTTP 429');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; status?: number };
    const detail = `HTTP ${res.status}${body.error ? ` ${body.error}` : ''}${body.status ? ` (AI ${body.status})` : ''}`;
    // The AI service itself was overloaded or down for a moment: retry soon, like "busy".
    const temporary = res.status === 503 || res.status === 504 || (body.error === 'ai_unavailable' && (!body.status || body.status >= 500));
    throw new AnalyzeError(temporary ? 'busy' : 'failed', temporary ? 30 : undefined, detail);
  }
  const body = (await res.json().catch(() => ({}))) as { result?: AnalyzeResult; imageHash?: string | null };
  if (!body.result) throw new AnalyzeError('failed', undefined, 'empty reply');
  return { result: body.result, imageHash: body.imageHash ?? null };
}

export function errorMessage(kind: AnalyzeErrorKind): string {
  switch (kind) {
    case 'not_configured':
      return 'The AI server address is not set yet. Add EXPO_PUBLIC_API_URL to the .env file.';
    case 'network':
      return 'No internet connection. Your scan is saved and will be analysed when you are back online.';
    case 'busy':
      return 'The free AI quota is busy right now. Your scan is saved and will be retried shortly.';
    case 'timeout':
      return 'The AI took too long to answer. Your scan is saved and will be retried.';
    default:
      return 'Something went wrong while reading the photo. You can retry from History.';
  }
}

// POST /api/analyze — the only endpoint. Keeps the Gemini key on the server.
// Env vars (Vercel → Project → Settings → Environment Variables):
//   GEMINI_API_KEY  your key from Google AI Studio (required)
//   GEMINI_MODEL    a current Gemini Flash model id from AI Studio, e.g. the one marked "Flash" (required)
//   APP_TOKEN       optional shared secret; if set, the app must send it as x-snapact-token
import { GoogleGenAI } from '@google/genai';

import { handleAnalyze } from '../lib/analyze.js';
import { dHash } from '../lib/imageHash.js';
import { systemPrompt } from '../lib/prompt.js';
import { analyzeJsonSchema } from '../lib/schema.js';

export const config = { maxDuration: 30 };

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) {
    return Response.json({ error: 'server_not_configured' }, { status: 500 });
  }
  const ai = new GoogleGenAI({ apiKey });

  return handleAnalyze(
    request,
    async (req) => {
      const res = await ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [{ inlineData: { mimeType: req.mimeType, data: req.image } }, { text: 'Read this photo and return the JSON.' }],
          },
        ],
        config: {
          systemInstruction: systemPrompt(req.today, req.timezone),
          responseMimeType: 'application/json',
          responseJsonSchema: analyzeJsonSchema,
          temperature: 0.2,
          abortSignal: AbortSignal.timeout(25_000),
        },
      });
      return res.text;
    },
    { appToken: process.env.APP_TOKEN, hash: dHash },
  );
}

export function GET(): Response {
  return Response.json({ ok: true, service: 'snapact', configured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL) });
}

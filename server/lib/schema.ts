// The shape of every AI answer. Gemini is asked to fill exactly this (structured output),
// and the server checks it again with zod before anything reaches the app.
// Keep in sync with src/features/analyze/types.ts in the app.
import { z } from 'zod';

const str = z.string();
const maybe = z.string().nullable();

export const ScanType = z.enum(['event', 'contact', 'place', 'text', 'receipt', 'link', 'product', 'other']);

export const AnalyzeResult = z.object({
  type: ScanType,
  confidence: z.number().min(0).max(1),
  language: str.describe('Main language of the text, BCP-47 like "en", "bn", "ar"'),
  title: str.describe('Short name for lists, max 60 characters'),
  summary: str.describe('One sentence summary'),
  rawText: str.describe('All readable text in the photo'),
  lowConfidenceFields: z.array(str).describe('Names of fields the user should double-check'),
  event: z
    .object({
      title: str,
      startDate: maybe.describe('YYYY-MM-DD'),
      startTime: maybe.describe('HH:mm, 24 hour'),
      endDate: maybe.describe('YYYY-MM-DD'),
      endTime: maybe.describe('HH:mm, 24 hour'),
      location: maybe,
      description: maybe,
    })
    .nullable(),
  contact: z
    .object({
      fullName: maybe,
      jobTitle: maybe,
      company: maybe,
      phones: z.array(str),
      emails: z.array(str),
      website: maybe,
      address: maybe,
    })
    .nullable(),
  place: z.object({ name: maybe, address: str }).nullable(),
  receipt: z
    .object({
      merchant: maybe,
      date: maybe.describe('YYYY-MM-DD'),
      currency: maybe.describe('ISO 4217 like BDT, USD'),
      total: z.number().nullable(),
      tax: z.number().nullable(),
      items: z.array(z.object({ name: str, quantity: z.number().nullable(), price: z.number().nullable() })),
    })
    .nullable(),
  link: z.object({ url: str, source: z.enum(['qr', 'printed']) }).nullable(),
  text: z.object({ cleanText: str, bullets: z.array(str) }).nullable(),
});

export type AnalyzeResult = z.infer<typeof AnalyzeResult>;

/** JSON Schema sent to Gemini as `responseJsonSchema` (the "$schema" marker is dropped; Gemini does not need it). */
const { $schema: _drop, ...schemaBody } = z.toJSONSchema(AnalyzeResult, { target: 'draft-7' }) as Record<string, unknown>;
export const analyzeJsonSchema = schemaBody;

export const AnalyzeRequest = z.object({
  image: z.string().min(100).max(4_000_000, 'Image too large'), // base64 JPEG, about 3 MB at most
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).default('image/jpeg'),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timezone: z.string().min(1).max(64),
  deviceId: z.string().min(8).max(64),
});
export type AnalyzeRequest = z.infer<typeof AnalyzeRequest>;

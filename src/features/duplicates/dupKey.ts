import type { AnalyzeResult } from '@/features/analyze/types';
import { toWesternDigits } from '@/lib/digits';

const norm = (s: string | null | undefined) => (s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
const digits = (s: string) => toWesternDigits(s).replace(/\D/g, '').slice(-9); // last 9 digits ignore country codes

/**
 * Keys that identify the same real-world thing, e.g. one event title + date, one phone number.
 * Two scans sharing any key are probably duplicates. Returned as "|key1|key2|" for a SQL LIKE.
 */
export function dupKeys(r: AnalyzeResult): string[] {
  const keys: string[] = [];
  if (r.event && norm(r.event.title)) keys.push(`event:${norm(r.event.title)}:${r.event.startDate ?? ''}`);
  if (r.contact) {
    r.contact.phones.map(digits).filter((d) => d.length >= 7).forEach((d) => keys.push(`phone:${d}`));
    r.contact.emails.map(norm).filter(Boolean).forEach((e) => keys.push(`email:${e}`));
  }
  if (r.link?.url) keys.push(`url:${norm(r.link.url).replace(/^https?:\/\//, '').replace(/\/+$/, '')}`);
  if (r.place && norm(r.place.address)) keys.push(`place:${norm(r.place.address)}`);
  if (r.receipt && (r.receipt.merchant || r.receipt.total !== null)) {
    keys.push(`receipt:${norm(r.receipt.merchant)}:${r.receipt.total ?? ''}:${r.receipt.date ?? ''}`);
  }
  return keys;
}

export const packKeys = (keys: string[]) => (keys.length ? `|${keys.join('|')}|` : null);

/** Number of differing bits between two 16-hex-character image hashes. */
export function hashDistance(a: string, b: string): number {
  if (a.length !== b.length) return 64;
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) {
      n += x & 1;
      x >>= 1;
    }
  }
  return n;
}

/** Photos whose hashes differ in this many bits or fewer are treated as the same picture. */
export const SAME_IMAGE_MAX_DISTANCE = 6;

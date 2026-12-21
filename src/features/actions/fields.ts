// Editable fields per scan type, addressed by dotted paths like "event.location"
// (the same names the AI uses in lowConfidenceFields).
import type { AnalyzeResult, ScanType } from '@/features/analyze/types';
import type { FeatherName } from '@/lib/icons';

export type FieldDef = { path: string; label: string; icon: FeatherName; multiline?: boolean; list?: boolean; numeric?: boolean };

export const FIELDS: Partial<Record<ScanType, FieldDef[]>> = {
  event: [
    { path: 'event.title', label: 'Title', icon: 'type' },
    { path: 'event.startDate', label: 'Date (YYYY-MM-DD)', icon: 'calendar' },
    { path: 'event.startTime', label: 'Time (HH:mm)', icon: 'clock' },
    { path: 'event.location', label: 'Location', icon: 'map-pin' },
    { path: 'event.description', label: 'Details', icon: 'align-left', multiline: true },
  ],
  contact: [
    { path: 'contact.fullName', label: 'Name', icon: 'user' },
    { path: 'contact.jobTitle', label: 'Job title', icon: 'briefcase' },
    { path: 'contact.company', label: 'Company', icon: 'home' },
    { path: 'contact.phones', label: 'Phone', icon: 'phone', list: true },
    { path: 'contact.emails', label: 'Email', icon: 'mail', list: true },
    { path: 'contact.website', label: 'Website', icon: 'globe' },
    { path: 'contact.address', label: 'Address', icon: 'map-pin', multiline: true },
  ],
  place: [
    { path: 'place.name', label: 'Name', icon: 'flag' },
    { path: 'place.address', label: 'Address', icon: 'map-pin', multiline: true },
  ],
  receipt: [
    { path: 'receipt.merchant', label: 'Shop', icon: 'shopping-bag' },
    { path: 'receipt.date', label: 'Date', icon: 'calendar' },
    { path: 'receipt.currency', label: 'Currency', icon: 'dollar-sign' },
    { path: 'receipt.total', label: 'Total', icon: 'hash', numeric: true },
    { path: 'receipt.tax', label: 'Tax', icon: 'percent', numeric: true },
  ],
  link: [{ path: 'link.url', label: 'Link', icon: 'link' }],
  text: [{ path: 'text.cleanText', label: 'Text', icon: 'file-text', multiline: true }],
};

export function fieldsFor(type: ScanType): FieldDef[] {
  return FIELDS[type] ?? [{ path: 'summary', label: 'Summary', icon: 'info', multiline: true }];
}

export function getField(r: AnalyzeResult, def: FieldDef): string {
  const [group, key] = def.path.split('.');
  const obj = (key ? (r as unknown as Record<string, Record<string, unknown> | null>)[group] : r) as Record<string, unknown> | null;
  const v = obj?.[key ?? group];
  if (Array.isArray(v)) return v.join(', ');
  if (v === null || v === undefined) return '';
  return String(v);
}

/** Returns a copy of the result with one field changed. */
export function setField(r: AnalyzeResult, def: FieldDef, text: string): AnalyzeResult {
  const [group, key] = def.path.split('.');
  const value = def.list
    ? text.split(',').map((s) => s.trim()).filter(Boolean)
    : def.numeric
      ? text.trim() === '' || Number.isNaN(Number(text)) ? null : Number(text)
      : text.trim() === '' ? null : text;
  if (!key) return { ...r, [group]: value ?? '' } as AnalyzeResult;
  const current = ((r as unknown as Record<string, Record<string, unknown> | null>)[group] ?? {}) as Record<string, unknown>;
  const next = { ...r, [group]: { ...current, [key]: value } } as AnalyzeResult;
  if (def.path === 'event.title' || def.path === 'contact.fullName' || def.path === 'place.name' || def.path === 'receipt.merchant') {
    next.title = typeof value === 'string' && value ? value : r.title;
  }
  return next;
}

export function isLowConfidence(r: AnalyzeResult, def: FieldDef): boolean {
  return r.lowConfidenceFields.includes(def.path);
}

import type { AnalyzeResult } from '@/features/analyze/types';
import { formatEventWhen } from './eventTimes';

const line = (label: string, v: string | null | undefined) => (v ? `${label}: ${v}` : null);

/** Plain-text version of a result, for Share and Copy. */
export function formatResult(r: AnalyzeResult): string {
  const out: (string | null)[] = [];
  if (r.type === 'event' && r.event) {
    out.push(r.event.title, line('When', formatEventWhen(r.event)), line('Where', r.event.location), r.event.description);
  } else if (r.type === 'contact' && r.contact) {
    const c = r.contact;
    out.push(c.fullName, [c.jobTitle, c.company].filter(Boolean).join(', ') || null, ...c.phones.map((p) => line('Phone', p)), ...c.emails.map((e) => line('Email', e)), line('Web', c.website), line('Address', c.address));
  } else if (r.type === 'place' && r.place) {
    out.push(r.place.name, r.place.address);
  } else if (r.type === 'receipt' && r.receipt) {
    const rc = r.receipt;
    const money = (n: number | null) => (n === null ? null : `${rc.currency ?? ''} ${n.toFixed(2)}`.trim());
    out.push(rc.merchant, line('Date', rc.date), ...rc.items.map((i) => `${i.quantity ? `${i.quantity} × ` : ''}${i.name}${i.price !== null ? ` — ${money(i.price)}` : ''}`), line('Tax', money(rc.tax)), line('Total', money(rc.total)));
  } else if (r.type === 'link' && r.link) {
    out.push(r.link.url);
  } else if (r.text) {
    out.push(r.text.cleanText);
  } else {
    out.push(r.title, r.summary, r.rawText || null);
  }
  return out.filter((x): x is string => Boolean(x && x.trim())).join('\n');
}

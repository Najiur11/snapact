import { toWesternDigits } from '@/lib/digits';
import { dupKeys, hashDistance } from '@/features/duplicates/dupKey';
import { rangeStart } from '@/features/history/dateRange';
import { fieldsFor, getField, setField } from '@/features/actions/fields';
import { formatResult } from '@/features/actions/formatResult';
import type { AnalyzeResult } from '@/features/analyze/types';

const base: AnalyzeResult = {
  type: 'contact', confidence: 0.9, language: 'en', title: 'John Doe', summary: 'Business card', rawText: '',
  lowConfidenceFields: ['contact.phones'], event: null, place: null, receipt: null, link: null, text: null,
  contact: { fullName: 'John Doe', jobTitle: 'Engineer', company: 'Acme', phones: ['+880 1711 000000'], emails: ['john@acme.com'], website: null, address: null },
};

describe('fields', () => {
  const phones = fieldsFor('contact').find((f) => f.path === 'contact.phones')!;
  it('reads list fields as comma text', () => {
    expect(getField(base, phones)).toBe('+880 1711 000000');
  });
  it('writes list fields back as arrays without touching the original', () => {
    const next = setField(base, phones, '111, 222');
    expect(next.contact!.phones).toEqual(['111', '222']);
    expect(base.contact!.phones).toEqual(['+880 1711 000000']);
  });
  it('keeps the list title in step with the name', () => {
    const name = fieldsFor('contact')[0];
    expect(setField(base, name, 'Jane Roe').title).toBe('Jane Roe');
  });
  it('parses numbers for numeric fields', () => {
    const total = fieldsFor('receipt').find((f) => f.path === 'receipt.total')!;
    const r = setField({ ...base, type: 'receipt', receipt: { merchant: null, date: null, currency: 'BDT', total: null, tax: null, items: [] } }, total, '450.5');
    expect(r.receipt!.total).toBe(450.5);
  });
});

describe('formatResult', () => {
  it('formats a contact for sharing', () => {
    const text = formatResult(base);
    expect(text).toContain('John Doe');
    expect(text).toContain('Phone: +880 1711 000000');
    expect(text).toContain('Email: john@acme.com');
  });
});


describe('date filter', () => {
  const now = new Date(2026, 11, 20, 15, 30); // Sunday 20 Dec 2026
  it('starts today at midnight', () => expect(rangeStart('today', now)).toBe(new Date(2026, 11, 20).getTime()));
  it('starts the week on Monday', () => expect(rangeStart('week', now)).toBe(new Date(2026, 11, 14).getTime()));
  it('starts the month on the 1st', () => expect(rangeStart('month', now)).toBe(new Date(2026, 11, 1).getTime()));
  it('has no start for any time', () => expect(rangeStart('any', now)).toBeUndefined());
});

describe('duplicate keys', () => {
  it('matches the same phone written differently', () => {
    const a = dupKeys({ ...base, type: 'contact', contact: { ...base.contact!, phones: ['+880 1711-223344'] } });
    const b = dupKeys({ ...base, type: 'contact', contact: { ...base.contact!, phones: ['01711223344'] } });
    expect(a.some((k) => b.includes(k))).toBe(true);
  });
  it('counts differing bits', () => {
    expect(hashDistance('0000000000000000', '000000000000000f')).toBe(4);
    expect(hashDistance('ffff', 'ffff')).toBe(0);
  });
});

describe('digits', () => {
  it('turns Bangla and Arabic digits into 0-9', () => {
    expect(toWesternDigits('০১৭১১-২২৩৩৪৪')).toBe('01711-223344');
    expect(toWesternDigits('٠١٢٣ ۴۵۶')).toBe('0123 456');
  });
  it('finds the same phone in Bangla and Western digits', () => {
    const a = dupKeys({ ...base, type: 'contact', contact: { ...base.contact!, phones: ['০১৭১১-২২৩৩৪৪'] } });
    const b = dupKeys({ ...base, type: 'contact', contact: { ...base.contact!, phones: ['+8801711223344'] } });
    expect(a.some((k) => b.includes(k))).toBe(true);
  });
});

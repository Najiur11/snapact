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

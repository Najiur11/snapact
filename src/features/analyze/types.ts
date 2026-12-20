// Mirror of server/lib/schema.ts (the AI answer). Keep the two in sync.
export type ScanType = 'event' | 'contact' | 'place' | 'text' | 'receipt' | 'link' | 'product' | 'other';

export type EventFields = {
  title: string;
  startDate: string | null; // YYYY-MM-DD
  startTime: string | null; // HH:mm
  endDate: string | null;
  endTime: string | null;
  location: string | null;
  description: string | null;
};
export type ContactFields = {
  fullName: string | null;
  jobTitle: string | null;
  company: string | null;
  phones: string[];
  emails: string[];
  website: string | null;
  address: string | null;
};
export type PlaceFields = { name: string | null; address: string };
export type ReceiptFields = {
  merchant: string | null;
  date: string | null;
  currency: string | null;
  total: number | null;
  tax: number | null;
  items: { name: string; quantity: number | null; price: number | null }[];
};
export type LinkFields = { url: string; source: 'qr' | 'printed' };
export type TextFields = { cleanText: string; bullets: string[] };

export type AnalyzeResult = {
  type: ScanType;
  confidence: number;
  language: string;
  title: string;
  summary: string;
  rawText: string;
  lowConfidenceFields: string[];
  event: EventFields | null;
  contact: ContactFields | null;
  place: PlaceFields | null;
  receipt: ReceiptFields | null;
  link: LinkFields | null;
  text: TextFields | null;
};

export const TYPE_LABEL: Record<ScanType, string> = {
  event: 'Event',
  contact: 'Contact',
  place: 'Place',
  text: 'Text',
  receipt: 'Receipt',
  link: 'Link',
  product: 'Product',
  other: 'Other',
};

// Everything a result can DO, ranked by usefulness for its type (smart suggestions).
// Calendar and Contacts save directly when allowed (so Undo works); otherwise they open the
// phone's own pre-filled form, where the user taps Save.
import * as Clipboard from 'expo-clipboard';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Share } from 'react-native';

import type { AnalyzeResult, ContactFields, EventFields } from '@/features/analyze/types';
import type { FeatherName } from '@/lib/icons';
import { toWesternDigits } from '@/lib/digits';
import { confirmAsync, notify } from '@/lib/notify';
import { calendarAccess, contactsAccess, createCalendarEvent, createContact } from './direct';
import { eventTimes } from './eventTimes';
import { formatResult } from './formatResult';
import { checkLink } from './linkSafety';

/** What happened, for the success message; `undo` is set when the action can be reversed. */
export type Outcome = { message: string; undo?: { kind: 'calendar' | 'contact'; ref: string } } | null;

export type Suggestion = { key: string; label: string; icon: FeatherName; run: () => Promise<Outcome> };

// ---- Calendar ----
async function openCalendarForm(e: EventFields): Promise<Outcome> {
  const { begin, end, allDay } = eventTimes(e);
  const extra: Record<string, string | number | boolean> = { title: e.title };
  if (e.location) extra.eventLocation = e.location;
  if (e.description) extra.description = e.description;
  if (begin !== undefined && end !== undefined) {
    extra.beginTime = begin;
    extra.endTime = end;
    extra.allDay = allDay;
  }
  try {
    await IntentLauncher.startActivityAsync('android.intent.action.INSERT', { data: 'content://com.android.calendar/events', extra });
  } catch {
    const fmt = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title });
    if (begin !== undefined && end !== undefined) q.set('dates', `${fmt(begin)}/${fmt(end)}`);
    if (e.location) q.set('location', e.location);
    if (e.description) q.set('details', e.description);
    await Linking.openURL(`https://calendar.google.com/calendar/render?${q.toString()}`);
  }
  return { message: 'Calendar opened with the details. Tap Save there.' };
}

export async function addToCalendar(e: EventFields): Promise<Outcome> {
  const access = await calendarAccess();
  if (access === 'cancel') return null;
  if (access === 'granted') {
    const id = await createCalendarEvent(e).catch(() => null);
    if (id) return { message: 'Event added to your calendar.', undo: { kind: 'calendar', ref: id } };
  }
  return openCalendarForm(e);
}

// ---- Contacts ----
async function openContactForm(c: ContactFields): Promise<Outcome> {
  const extra: Record<string, string> = {};
  if (c.fullName) extra.name = c.fullName;
  if (c.company) extra.company = c.company;
  if (c.jobTitle) extra.job_title = c.jobTitle;
  const phones = c.phones.map(toWesternDigits);
  if (phones[0]) extra.phone = phones[0];
  if (phones[1]) extra.secondary_phone = phones[1];
  if (phones[2]) extra.tertiary_phone = phones[2];
  if (c.emails[0]) extra.email = c.emails[0];
  if (c.emails[1]) extra.secondary_email = c.emails[1];
  if (c.address) extra.postal = c.address;
  if (c.website) extra.notes = c.website;
  try {
    await IntentLauncher.startActivityAsync('android.intent.action.INSERT', { type: 'vnd.android.cursor.dir/raw_contact', extra });
    return { message: 'Contacts opened with the details. Tap Save there.' };
  } catch {
    notify('No contacts app found', 'Copy the details instead and add them by hand.');
    return null;
  }
}

export async function saveContact(c: ContactFields): Promise<Outcome> {
  const access = await contactsAccess();
  if (access === 'cancel') return null;
  if (access === 'granted') {
    const id = await createContact(c).catch(() => null);
    if (id) return { message: 'Contact saved to your phone.', undo: { kind: 'contact', ref: id } };
  }
  return openContactForm(c);
}

// ---- Others ----
export async function openInMaps(query: string): Promise<Outcome> {
  const q = encodeURIComponent(query);
  try {
    await Linking.openURL(`geo:0,0?q=${q}`);
  } catch {
    await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`);
  }
  return { message: 'Opened in Maps.' };
}

export async function openLinkSafely(raw: string): Promise<Outcome> {
  const check = checkLink(raw);
  if (!check.ok || !check.url) {
    notify('Link blocked', check.warnings.join('\n'));
    return null;
  }
  const message = check.warnings.length
    ? `${check.host}\n\nBe careful:\n• ${check.warnings.join('\n• ')}`
    : `This will open ${check.host} in your browser.`;
  const ok = await confirmAsync(check.warnings.length ? 'Check this link' : 'Open link?', message, 'Open');
  if (!ok) return null;
  await Linking.openURL(check.url);
  return { message: `Opened ${check.host}.` };
}

export async function copyText(text: string, what = 'Text'): Promise<Outcome> {
  await Clipboard.setStringAsync(text);
  return { message: `${what} copied.` };
}

export const copyResult = (r: AnalyzeResult) => copyText(formatResult(r), 'Details');

export async function shareResult(r: AnalyzeResult): Promise<Outcome> {
  const res = await Share.share({ message: formatResult(r) });
  return res.action === Share.sharedAction ? { message: 'Shared.' } : null;
}

async function openUrl(url: string, message: string): Promise<Outcome> {
  await Linking.openURL(url);
  return { message };
}

/** Ranked actions for a result: the first is the main button, the rest are suggestions. */
export function suggestionsFor(r: AnalyzeResult): Suggestion[] {
  const list: Suggestion[] = [];
  const copyAll: Suggestion = { key: 'copy', label: 'Copy Details', icon: 'copy', run: () => copyResult(r) };
  if (r.type === 'event' && r.event) {
    const e = r.event;
    list.push({ key: 'calendar', label: 'Add to Calendar', icon: 'calendar', run: () => addToCalendar(e) });
    if (e.location) list.push({ key: 'maps', label: 'Directions', icon: 'map-pin', run: () => openInMaps(e.location!) });
    list.push(copyAll);
  } else if (r.type === 'contact' && r.contact) {
    const c = r.contact;
    list.push({ key: 'contact', label: 'Save Contact', icon: 'user-plus', run: () => saveContact(c) });
    if (c.phones[0]) list.push({ key: 'call', label: 'Call', icon: 'phone', run: () => openUrl(`tel:${toWesternDigits(c.phones[0]).replace(/[^\d+]/g, '')}`, 'Calling…') });
    if (c.emails[0]) list.push({ key: 'email', label: 'Email', icon: 'mail', run: () => openUrl(`mailto:${c.emails[0]}`, 'Email app opened.') });
    if (c.website) list.push({ key: 'web', label: 'Website', icon: 'globe', run: () => openLinkSafely(c.website!) });
    if (c.address) list.push({ key: 'maps', label: 'Map', icon: 'map-pin', run: () => openInMaps(c.address!) });
    list.push(copyAll);
  } else if (r.type === 'place' && r.place) {
    const p = r.place;
    list.push({ key: 'maps', label: 'Open in Maps', icon: 'map-pin', run: () => openInMaps([p.name, p.address].filter(Boolean).join(', ')) });
    list.push({ key: 'copy', label: 'Copy Address', icon: 'copy', run: () => copyText(p.address, 'Address') });
  } else if (r.type === 'link' && r.link) {
    const l = r.link;
    list.push({ key: 'link', label: 'Open Link', icon: 'external-link', run: () => openLinkSafely(l.url) });
    list.push({ key: 'copy', label: 'Copy Link', icon: 'copy', run: () => copyText(l.url, 'Link') });
  } else {
    list.push({ ...copyAll, label: r.type === 'receipt' ? 'Copy Receipt' : 'Copy Text' });
  }
  return list;
}

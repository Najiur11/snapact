// The things a result can DO. Calendar and Contacts open Android's own "new event/contact"
// screen with everything filled in, so the user just taps Save: no permissions needed,
// and nothing is written without the user seeing it.
import * as Clipboard from 'expo-clipboard';
import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Share } from 'react-native';

import type { AnalyzeResult, ContactFields, EventFields } from '@/features/analyze/types';
import { confirmAsync, notify } from '@/lib/notify';
import { eventTimes } from './eventTimes';
import { formatResult } from './formatResult';
import { checkLink } from './linkSafety';

export async function addToCalendar(e: EventFields): Promise<void> {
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
    // No calendar app handles the intent: fall back to Google Calendar in the browser.
    const fmt = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title });
    if (begin !== undefined && end !== undefined) q.set('dates', `${fmt(begin)}/${fmt(end)}`);
    if (e.location) q.set('location', e.location);
    if (e.description) q.set('details', e.description);
    await Linking.openURL(`https://calendar.google.com/calendar/render?${q.toString()}`);
  }
}

export async function saveContact(c: ContactFields): Promise<void> {
  const extra: Record<string, string> = {};
  if (c.fullName) extra.name = c.fullName;
  if (c.company) extra.company = c.company;
  if (c.jobTitle) extra.job_title = c.jobTitle;
  if (c.phones[0]) extra.phone = c.phones[0];
  if (c.phones[1]) extra.secondary_phone = c.phones[1];
  if (c.phones[2]) extra.tertiary_phone = c.phones[2];
  if (c.emails[0]) extra.email = c.emails[0];
  if (c.emails[1]) extra.secondary_email = c.emails[1];
  if (c.address) extra.postal = c.address;
  if (c.website) extra.notes = c.website;
  try {
    await IntentLauncher.startActivityAsync('android.intent.action.INSERT', { type: 'vnd.android.cursor.dir/raw_contact', extra });
  } catch {
    notify('No contacts app found', 'Copy the details instead and add them by hand.');
  }
}

export async function openInMaps(query: string): Promise<void> {
  const q = encodeURIComponent(query);
  try {
    await Linking.openURL(`geo:0,0?q=${q}`);
  } catch {
    await Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`);
  }
}

export async function openLinkSafely(raw: string): Promise<void> {
  const check = checkLink(raw);
  if (!check.ok || !check.url) {
    notify('Link blocked', check.warnings.join('\n'));
    return;
  }
  const message = check.warnings.length
    ? `${check.host}\n\nBe careful:\n• ${check.warnings.join('\n• ')}`
    : `This will open ${check.host} in your browser.`;
  const ok = await confirmAsync(check.warnings.length ? 'Check this link' : 'Open link?', message, 'Open');
  if (ok) await Linking.openURL(check.url);
}

export async function copyResult(r: AnalyzeResult): Promise<void> {
  await Clipboard.setStringAsync(formatResult(r));
}

export async function shareResult(r: AnalyzeResult): Promise<void> {
  await Share.share({ message: formatResult(r) });
}

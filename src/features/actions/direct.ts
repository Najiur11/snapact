// Saving straight into the phone's Calendar / Contacts (with permission), so the app gets back
// the new item's id and can offer Undo. If permission is refused, callers fall back to opening
// Android's own pre-filled form (no permission needed, but no Undo).
import * as Calendar from 'expo-calendar/legacy';
import * as Contacts from 'expo-contacts/legacy';

import type { ContactFields, EventFields } from '@/features/analyze/types';
import { toWesternDigits } from '@/lib/digits';
import { chooseAsync } from '@/lib/notify';
import { eventTimes } from './eventTimes';

export type Access = 'granted' | 'fallback' | 'cancel';

async function ask(
  what: 'calendar' | 'contacts',
  get: () => Promise<{ granted: boolean; canAskAgain: boolean }>,
  request: () => Promise<{ granted: boolean }>,
): Promise<Access> {
  const current = await get();
  if (current.granted) return 'granted';
  const app = what === 'calendar' ? 'Calendar' : 'Contacts';
  if (!current.canAskAgain) return 'fallback'; // blocked earlier: use the form instead of nagging
  const choice = await chooseAsync(
    `Save directly to ${app}?`,
    `With ${what} access, SnapAct adds it for you and you can Undo afterwards. SnapAct only adds what you confirm here and never reads your other ${what === 'calendar' ? 'events' : 'contacts'}.\n\nOr open the ${app} app with everything filled in and tap Save there.`,
    [
      { key: 'allow', label: 'Allow access' },
      { key: 'form', label: `Open ${app} app` },
      { key: 'cancel', label: 'Cancel', cancel: true },
    ],
  );
  if (choice === 'cancel' || choice === null) return 'cancel';
  if (choice === 'form') return 'fallback';
  return (await request()).granted ? 'granted' : 'fallback';
}

export const calendarAccess = () => ask('calendar', Calendar.getCalendarPermissionsAsync, Calendar.requestCalendarPermissionsAsync);
export const contactsAccess = () => ask('contacts', Contacts.getPermissionsAsync, Contacts.requestPermissionsAsync);

/** Picks the calendar to write to: the primary one the user owns, else any writable one. */
async function writableCalendarId(): Promise<string | null> {
  const list = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const writable = list.filter((c) => c.allowsModifications && c.isVisible !== false);
  const best =
    writable.find((c) => c.isPrimary) ??
    writable.find((c) => c.accessLevel === Calendar.CalendarAccessLevel.OWNER) ??
    writable[0];
  return best?.id ?? null;
}

/** Creates the event and returns its id, or null if there is no writable calendar or no date. */
export async function createCalendarEvent(e: EventFields): Promise<string | null> {
  const { begin, end, allDay } = eventTimes(e);
  if (begin === undefined || end === undefined) return null; // without a date the form is the better place
  const calendarId = await writableCalendarId();
  if (!calendarId) return null;
  return Calendar.createEventAsync(calendarId, {
    title: e.title,
    startDate: new Date(begin),
    endDate: new Date(end),
    allDay,
    location: e.location ?? undefined,
    notes: e.description ? `${e.description}\n\nAdded with SnapAct` : 'Added with SnapAct',
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  await Calendar.deleteEventAsync(id);
}

export async function createContact(c: ContactFields): Promise<string> {
  const name = c.fullName?.trim() || c.company?.trim() || c.emails[0] || c.phones[0] || 'New contact';
  const contact: Contacts.Contact = {
    contactType: Contacts.ContactTypes.Person,
    name,
    company: c.company ?? undefined,
    jobTitle: c.jobTitle ?? undefined,
    phoneNumbers: c.phones.map((number, i) => ({ label: i === 0 ? 'mobile' : 'work', number: toWesternDigits(number) })),
    emails: c.emails.map((email) => ({ label: 'work', email })),
    addresses: c.address ? [{ label: 'work', street: c.address }] : undefined,
    urlAddresses: c.website ? [{ label: 'website', url: c.website }] : undefined,
    note: 'Added with SnapAct',
  };
  // Android needs a first name to show the contact nicely; split "First Last".
  const parts = (c.fullName ?? '').trim().split(/\s+/);
  if (parts[0]) {
    contact.firstName = parts[0];
    if (parts.length > 1) contact.lastName = parts.slice(1).join(' ');
  }
  return Contacts.addContactAsync(contact);
}

export async function deleteContact(id: string): Promise<void> {
  await Contacts.removeContactAsync(id);
}

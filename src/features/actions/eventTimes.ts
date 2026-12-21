import type { EventFields } from '@/features/analyze/types';

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME = /^(\d{1,2}):(\d{2})$/;

/** Turns the AI's date/time strings into local timestamps for a calendar event. */
export function eventTimes(e: Pick<EventFields, 'startDate' | 'startTime' | 'endDate' | 'endTime'>): {
  begin?: number;
  end?: number;
  allDay: boolean;
} {
  const d = e.startDate?.match(DATE);
  if (!d) return { allDay: false };
  const [y, m, day] = [Number(d[1]), Number(d[2]) - 1, Number(d[3])];
  const t = e.startTime?.match(TIME);
  if (!t) {
    const begin = new Date(y, m, day).getTime();
    const ed = e.endDate?.match(DATE);
    const endDay = ed ? new Date(Number(ed[1]), Number(ed[2]) - 1, Number(ed[3]) + 1).getTime() : new Date(y, m, day + 1).getTime();
    return { begin, end: Math.max(endDay, begin + 86_400_000), allDay: true };
  }
  const begin = new Date(y, m, day, Number(t[1]), Number(t[2])).getTime();
  const ed = (e.endDate ?? e.startDate)?.match(DATE);
  const et = e.endTime?.match(TIME);
  let end = begin + 60 * 60 * 1000; // default: one hour
  if (ed && et) {
    const candidate = new Date(Number(ed[1]), Number(ed[2]) - 1, Number(ed[3]), Number(et[1]), Number(et[2])).getTime();
    if (candidate > begin) end = candidate;
  }
  return { begin, end, allDay: false };
}

/** "Dec 28, 2026 · 9:00 AM" for display. */
export function formatEventWhen(e: Pick<EventFields, 'startDate' | 'startTime'>): string | null {
  const { begin, allDay } = eventTimes({ ...e, endDate: null, endTime: null });
  if (begin === undefined) return null;
  const d = new Date(begin);
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  if (allDay) return date;
  return `${date} · ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}
